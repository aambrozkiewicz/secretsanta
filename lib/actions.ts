'use server';
import { getLocale, getTranslations } from './i18n/server';
import { dictionaries, format, storedLocale } from './i18n';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { db } from './db';
import { generateSecretSantas } from './draw';
import { hashToken, newToken, validPassword } from './tokens';
import { appUrl, deliverMail, participantUrl } from './mail';
import { notifyExchangeCreated } from './ntfy';

const peopleSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1).max(60),
      email: z.email().trim().toLowerCase().max(254),
    }),
  )
  .min(2)
  .max(50);
export type ActionResult = { error?: string; success?: string };
const cookieName = 'santa-organizer';
export async function getExchange() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  return db.exchange.findUnique({
    where: { adminHash: hashToken(token) },
    include: {
      people: {
        select: {
          id: true,
          name: true,
          email: true,
          openedAt: true,
          revision: true,
        },
        orderBy: { name: 'asc' },
      },
      mail: {
        where: { key: { startsWith: 'invite:' } },
        select: { sentAt: true },
      },
    },
  });
}
export async function createExchange(
  input: unknown,
  password: string,
): Promise<ActionResult> {
  const locale = await getLocale();
  const t = await getTranslations();
  if (!validPassword(typeof password === 'string' ? password : ''))
    return {
      error: t.wrongPassword,
    };
  const parsed = peopleSchema.safeParse(input);
  if (!parsed.success)
    return {
      error: t.invalidPeople,
    };
  if (new Set(parsed.data.map((p) => p.email)).size !== parsed.data.length)
    return { error: t.uniqueEmails };
  if (await getExchange()) return { error: t.alreadyDrawn };
  const adminToken = newToken();
  const people = parsed.data.map((p) => ({
    ...p,
    locale,
    id: newToken(),
    token: newToken(),
  }));
  const pairs = generateSecretSantas(people);
  // Validate the configured origin before committing any assignments.
  const invitations = people.map((p) => ({
    key: `invite:${p.id}`,
    to: p.email,
    locale,
    subject: t.inviteSubject,
    text: format(t.inviteText, { name: p.name, url: participantUrl(p.token) }),
  }));
  const exchange = await db.$transaction(async (tx) => {
    const event = await tx.exchange.create({
      data: {
        adminHash: hashToken(adminToken),
        people: { create: people },
        mail: { create: invitations },
      },
    });
    for (const [giver, recipient] of pairs)
      await tx.person.update({
        where: { id: giver.id },
        data: { recipientId: recipient.id },
      });
    return event;
  });
  (await cookies()).set(cookieName, adminToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  after(() => deliverMail(exchange.id));
  after(() =>
    notifyExchangeCreated({
      id: exchange.id,
      createdAt: exchange.createdAt,
      locale,
      appUrl: appUrl(),
      people,
    }),
  );
  revalidatePath(`/${await getLocale()}/`);
  return {
    success: t.drawSuccess,
  };
}
export async function retryMail(): Promise<ActionResult> {
  const t = await getTranslations();
  const exchange = await getExchange();
  if (!exchange) return { error: t.noAccess };
  await deliverMail(exchange.id);
  revalidatePath(`/${await getLocale()}/`);
  const pending = await db.mail.count({
    where: {
      exchangeId: exchange.id,
      sentAt: null,
      key: { startsWith: 'invite:' },
    },
  });
  return pending
    ? {
        error: t.deliveryPending,
      }
    : { success: t.allMailSent };
}
export async function saveWishes(
  token: string,
  input: string,
): Promise<ActionResult> {
  const locale = await getLocale();
  const t = await getTranslations();
  if (!/^[a-f0-9]{64}$/.test(token)) return { error: t.invalidLink };
  const parsed = z.string().trim().min(1).max(5000).safeParse(input);
  if (!parsed.success) return { error: t.invalidWishes };
  const person = await db.person.findUnique({
    where: { token },
    include: { santa: true },
  });
  if (!person?.santa) return { error: t.drawNotFound };
  await db.person.update({ where: { id: person.id }, data: { locale } });
  if (person.wishes === parsed.data) return { success: t.alreadySaved };
  const url = participantUrl(person.santa.token);
  const mailLocale = storedLocale(person.santa.locale);
  const mailText = dictionaries[mailLocale];
  try {
    await db.$transaction(async (tx) => {
      // Optimistic revision prevents duplicate notifications from concurrent saves.
      const updated = await tx.person.updateMany({
        where: { id: person.id, revision: person.revision },
        data: { wishes: parsed.data, revision: { increment: 1 } },
      });
      if (!updated.count) throw new Error('CONFLICT');
      await tx.mail.create({
        data: {
          exchangeId: person.exchangeId,
          key: `wishes:${person.id}:${person.revision + 1}`,
          to: person.santa!.email,
          locale: mailLocale,
          subject: format(
            person.revision
              ? mailText.wishesUpdatedSubject
              : mailText.wishesSubject,
            { name: person.name },
          ),
          text: format(
            person.revision ? mailText.wishesUpdatedText : mailText.wishesText,
            { santa: person.santa!.name, name: person.name, url },
          ),
        },
      });
    });
  } catch {
    return {
      error: t.saveConflict,
    };
  }
  after(() => deliverMail(person.exchangeId));
  revalidatePath(`/${locale}/s/${token}/`);
  return {
    success: t.saveSuccess,
  };
}

export async function revealRecipient(token: string): Promise<ActionResult> {
  const t = await getTranslations();
  if (!/^[a-f0-9]{64}$/.test(token)) return { error: t.invalidLink };
  const person = await db.person.findUnique({
    where: { token },
    select: { id: true, recipientId: true },
  });
  if (!person?.recipientId) return { error: t.drawNotFound };
  // Preserve the first reveal time, including concurrent clicks in other tabs.
  await db.person.updateMany({
    where: { id: person.id, revealedAt: null },
    data: { revealedAt: new Date() },
  });
  for (const locale of ['pl', 'en']) revalidatePath(`/${locale}/s/${token}/`);
  return {};
}

export async function markLinkOpened(token: string): Promise<void> {
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  const locale = await getLocale();
  await db.person.updateMany({
    where: { token, recipientId: { not: null } },
    data: { locale },
  });
  await db.person.updateMany({
    where: { token, openedAt: null, recipientId: { not: null } },
    data: { openedAt: new Date() },
  });
}
