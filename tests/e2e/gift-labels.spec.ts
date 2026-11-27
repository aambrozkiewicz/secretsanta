import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../../generated/prisma/client';
import pl from '../../lib/i18n/pl.json' with { type: 'json' };
import en from '../../lib/i18n/en.json' with { type: 'json' };

const dictionaries = { pl, en };

// Use the same isolated database as the Playwright web server, never the app DB.
const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: 'file:./prisma/e2e.db' }),
});
const token = randomBytes(32).toString('hex');
const longToken = randomBytes(32).toString('hex');
const longName = 'Żaneta-Aleksandra Świętochowska-Mikołajczyk'.padEnd(60, 'a');
let exchangeId: string;

test.beforeAll(async () => {
  const exchange = await db.exchange.create({
    data: {
      adminHash: randomBytes(32).toString('hex'),
      people: {
        create: [
          { name: 'Nadawca', email: 'giver@example.com', token },
          { name: 'Łucja', email: 'recipient@example.com', token: longToken },
        ],
      },
    },
    include: { people: true },
  });
  exchangeId = exchange.id;
  for (const [index, person] of exchange.people.entries()) {
    await db.person.update({
      where: { id: person.id },
      data: { recipientId: exchange.people[1 - index].id },
    });
  }
});

test.afterAll(async () => {
  if (exchangeId) await db.exchange.delete({ where: { id: exchangeId } });
  await db.$disconnect();
});

test('three A4 projects print the correct pages, with a folded cover and personalised inside', async ({
  page,
}, testInfo) => {
  const t = dictionaries.pl;
  await page.goto(`/pl/s/${token}/`);
  await expect(page.getByRole('button', { name: t.giftTitle })).toHaveCount(0);
  await expect(
    page.getByRole('tab', { name: t.tabPrint, exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: t.reveal }).click();
  await page.getByRole('button', { name: t.prepareGiftCard }).click();
  await expect(page.getByRole('heading', { name: t.giftTitle })).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printed = String(
        document.querySelectorAll('.gift-print-root > .gift-paper').length,
      );
    };
  });
  const message = 'Wesołych Świąt, Łucja! <b>To jest tekst</b> & dużo radości.';
  await page.getByLabel(t.giftMessageLabel).fill(message);
  await page.getByRole('button', { name: t.giftInside, exact: true }).click();
  await expect(page.locator('.gift-preview .gift-card-message')).toHaveText(
    message,
  );
  await expect(page.locator('.gift-preview .gift-card-message b')).toHaveCount(
    0,
  );
  await page.locator('.gift-labels').screenshot({
    path: testInfo.outputPath('folded-card-inside-desktop.png'),
  });

  for (const [index, design] of [
    t.giftDesignCard,
    t.giftDesignLabel,
    t.giftDesignStaple,
  ].entries()) {
    await page.getByText(design, { exact: true }).click();
    await expect(
      page.getByRole('radio', { name: new RegExp(`^${design}`) }),
    ).toBeChecked();
    await page.getByRole('button', { name: t.giftPrint }).click();
    await expect(page.locator('body')).toHaveAttribute(
      'data-printed',
      index !== 2 ? '2' : '1',
    );
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('header')).toBeHidden();
    await expect(page.getByLabel(t.wishList)).toBeHidden();
    const printed = page.locator('.gift-print-root');
    await expect(printed.locator('.gift-recipient')).toHaveText('Łucja');
    await expect(printed).not.toContainText('Nadawca');
    await expect(printed.locator('a, input, textarea')).toHaveCount(0);
    const box = await printed.locator('.gift-paper').first().boundingBox();
    expect(box!.width).toBeCloseTo(((index !== 2 ? 277 : 190) * 96) / 25.4, 0);
    expect(box!.height).toBeCloseTo(((index !== 2 ? 189 : 276) * 96) / 25.4, 0);
    if (index === 0) {
      const front = await printed.locator('.gift-card-front').boundingBox();
      const inside = await printed
        .locator('.gift-inscription-copy')
        .boundingBox();
      expect(front!.x).toBeGreaterThan(box!.width / 2 - 1);
      expect(inside!.x).toBeGreaterThan(box!.width / 2);
      await expect(printed.locator('.gift-card-message')).toHaveText(message);
    }
    if (index === 1) {
      const outside = printed.locator('.gift-paper').first();
      const panels = await outside.locator('.gift-label-panels').boundingBox();
      const cover = await outside.locator('.gift-label-cover').boundingBox();
      const fold = await outside.locator('.gift-fold-guide').boundingBox();
      const holes = outside.locator('.gift-label-hole');
      await expect(holes).toHaveCount(2);
      await expect(outside.locator('.gift-recipient')).toHaveCount(0);
      await expect(
        printed.locator('.gift-paper').nth(1).locator('.gift-recipient'),
      ).toHaveText('Łucja');
      await expect(printed.locator('.gift-label-hole-note')).toHaveCount(0);
      const back = (await holes.nth(0).boundingBox())!;
      const front = (await holes.nth(1).boundingBox())!;
      const backCentre = back.x + back.width / 2;
      const frontCentre = front.x + front.width / 2;
      // Mirroring around the fold must put both punch marks in the same spot.
      expect(fold!.x - backCentre).toBeCloseTo(frontCentre - fold!.x, 0);
      expect(back.y).toBeCloseTo(front.y, 1);
      expect(cover!.width).toBeCloseTo((70 * 96) / 25.4, 0);
      expect(cover!.height).toBeCloseTo((90 * 96) / 25.4, 0);
      expect(front.width).toBeCloseTo((6 * 96) / 25.4, 0);
      expect(frontCentre - cover!.x).toBeCloseTo((10 * 96) / 25.4, 0);
      expect(front.y + front.height / 2 - panels!.y).toBeCloseTo(
        (10 * 96) / 25.4,
        0,
      );
    }
    if (index === 2) {
      const tag = await printed.locator('.gift-staple-tag').boundingBox();
      expect(tag!.width).toBeCloseTo((55 * 96) / 25.4, 0);
      expect(tag!.height).toBeCloseTo((127.5 * 96) / 25.4, 0);
      await expect(printed.locator('.gift-staple-mark')).toHaveText(
        t.giftStapleMark,
      );
    }
    const pdf = await page.pdf({
      path: testInfo.outputPath(`project-${index}.pdf`),
      preferCSSPageSize: true,
      printBackground: true,
    });
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(
      index !== 2 ? 2 : 1,
    );
    await printed
      .locator('.gift-paper')
      .first()
      .screenshot({ path: testInfo.outputPath(`project-${index}-print.png`) });
    await page.emulateMedia({ media: 'screen' });
    await expect(printed).toBeHidden();
  }

  await page.getByText(t.giftDesignCard, { exact: true }).click();
  await page.getByRole('button', { name: t.giftOutside, exact: true }).click();
  await page
    .locator('.gift-labels')
    .screenshot({ path: testInfo.outputPath('gift-projects-desktop.png') });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const design of [
    t.giftDesignCard,
    t.giftDesignLabel,
    t.giftDesignStaple,
  ]) {
    await page.getByText(design, { exact: true }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page
      .locator('.gift-labels')
      .screenshot({ path: testInfo.outputPath(`${design}-mobile.png`) });
  }
});

test('English projects fit long names and custom wishes and support keyboard selection', async ({
  page,
}, testInfo) => {
  await db.person.update({ where: { token }, data: { name: longName } });
  const t = dictionaries.en;
  await page.goto(`/en/s/${longToken}/`);
  await expect(
    page.getByRole('tab', { name: t.tabPrint, exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: t.reveal }).click();
  await page.getByRole('button', { name: t.prepareGiftCard }).click();
  await expect(page.getByRole('heading', { name: t.giftTitle })).toBeVisible();
  await page
    .getByRole('radio', { name: new RegExp(`^${t.giftDesignCard}`) })
    .focus();
  await page.keyboard.press('ArrowRight');
  await expect(
    page.getByRole('radio', { name: new RegExp(`^${t.giftDesignLabel}`) }),
  ).toBeChecked();
  await page.evaluate(() => {
    window.print = () => {};
  });
  for (const [index, design] of [
    t.giftDesignCard,
    t.giftDesignLabel,
    t.giftDesignStaple,
  ].entries()) {
    await page.getByText(design, { exact: true }).click();
    if (index === 0) {
      await page
        .getByLabel(t.giftMessageLabel)
        .fill(
          'A wonderful Christmas, full of warmth, joy and dreams come true! '
            .repeat(4)
            .slice(0, 240),
        );
    }
    await page.getByRole('button', { name: t.giftPrint }).click();
    await page.emulateMedia({ media: 'print' });
    const printed = page.locator('.gift-print-root');
    await expect(printed.locator('.gift-recipient')).toHaveText(longName);
    await expect(printed).toContainText('from your Secret Santa');
    const fits = await printed
      .locator('.gift-inscription-copy, .gift-label-copy, .gift-staple-copy')
      .evaluate((copy) => {
        const outer = copy.getBoundingClientRect();
        return [...copy.children].every((child) => {
          const box = child.getBoundingClientRect();
          return (
            box.top >= outer.top - 1 &&
            box.bottom <= outer.bottom + 1 &&
            box.left >= outer.left - 1 &&
            box.right <= outer.right + 1
          );
        });
      });
    expect(fits).toBe(true);
    await printed.screenshot({
      path: testInfo.outputPath(`long-name-${index}-print.png`),
    });
    await page.emulateMedia({ media: 'screen' });
  }
  await page.getByRole('tab', { name: t.tabLetter, exact: true }).click();
  await expect(
    page.getByRole('radio', { name: new RegExp(`^${t.giftDesignCard}`) }),
  ).toBeHidden();
  await page.getByRole('tab', { name: t.tabLetter, exact: true }).click();
  await expect(page.getByLabel(t.wishList)).toBeVisible();
});

test('mobile projects keep the complete artwork inside each sample', async ({
  page,
}, testInfo) => {
  await db.person.update({
    where: { token },
    data: { name: 'Olek', revealedAt: new Date() },
  });
  await page.goto(`/pl/s/${token}/`);
  await page.getByRole('tab', { name: pl.tabPrint, exact: true }).click();
  for (const width of [320, 375, 402]) {
    await page.setViewportSize({ width, height: 874 });
    const samplesFit = await page
      .locator('.gift-design-sample')
      .evaluateAll((samples) =>
        samples.every((sample) => {
          const frame = sample.getBoundingClientRect();
          const artwork = sample
            .querySelector(
              '.gift-card-front, .gift-label-cover, .gift-staple-sample',
            )!
            .getBoundingClientRect();
          return (
            artwork.left >= frame.left + 1 &&
            artwork.right <= frame.right - 1 &&
            artwork.top >= frame.top + 1 &&
            artwork.bottom <= frame.bottom - 1
          );
        }),
      );
    expect(samplesFit, `Artwork fits at ${width}px`).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`participant-${width}.png`),
      fullPage: true,
    });
  }
});
