import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../../generated/prisma/client';
import pl from '../../lib/i18n/pl.json' with { type: 'json' };

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: 'file:./prisma/e2e.db' }),
});
let token: string;
let recipientToken: string;
let exchangeId: string;

test.beforeEach(async () => {
  token = randomBytes(32).toString('hex');
  recipientToken = randomBytes(32).toString('hex');
  const exchange = await db.exchange.create({
    data: {
      adminHash: randomBytes(32).toString('hex'),
      people: {
        create: [
          { name: 'Ania', email: 'ania@example.com', token },
          {
            name: 'Kuba',
            email: 'kuba@example.com',
            token: recipientToken,
            wishes: 'Herbata i książka',
          },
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

test.afterEach(async () => {
  if (exchangeId) await db.exchange.delete({ where: { id: exchangeId } });
});

test.afterAll(async () => {
  await db.$disconnect();
});

test('Pulse loads once on the home page and never on private or invalid pages', async ({
  page,
}) => {
  const trackerRequests: string[] = [];
  await page.route('https://pulse.ambrozkiewicz.com/**', async (route) => {
    trackerRequests.push(route.request().url());
    await route.fulfill({
      contentType: 'application/javascript',
      body: `document.body.dataset.pulseSite = document.currentScript.dataset.site;`,
    });
  });

  await page.goto(`/pl/s/${token}/`);
  await expect(page.getByRole('button', { name: pl.reveal })).toBeVisible();
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hi, Ania.' })).toBeVisible();
  await page.getByRole('link', { name: 'Secret Santa', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-pulse-site',
    'secretsanta',
  );
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Hi, Ania.' })).toBeVisible();
  await expect(page.locator('#pulse-analytics')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveAttribute('data-pulse-site');
  expect(trackerRequests).toHaveLength(1);
  await page.goto('/en/s/' + '0'.repeat(64) + '/');
  await expect(
    page.getByRole('heading', { name: 'This secret is out of reach.' }),
  ).toBeVisible();
  expect(trackerRequests).toHaveLength(1);
  await expect(page.locator('#pulse-analytics')).toHaveCount(0);

  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-pulse-site',
    'secretsanta',
  );
  await page.getByRole('link', { name: 'Polski', exact: true }).click();
  await expect(page).toHaveURL(/\/pl\/$/);
  await expect(
    page.getByRole('textbox', { name: 'Imię', exact: true }),
  ).toBeVisible();
  await expect(page.locator('#pulse-analytics')).toHaveCount(1);
  expect(trackerRequests).toEqual([
    'https://pulse.ambrozkiewicz.com/tracker.js',
    'https://pulse.ambrozkiewicz.com/tracker.js',
  ]);

  // A participant opening an invitation gets a fresh, untracked document.
  await page.goto(`/pl/s/${token}/`);
  await expect(page.getByRole('button', { name: pl.reveal })).toBeVisible();
  await expect(page.locator('#pulse-analytics')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveAttribute('data-pulse-site');
  expect(trackerRequests).toHaveLength(2);
});

test('only clicking reveal persists the result across reloads, browsers and languages', async ({
  page,
  browser,
}) => {
  const url = `/pl/s/${token}/`;
  await page.goto(url);
  await expect
    .poll(
      async () =>
        (await db.person.findUniqueOrThrow({ where: { token } })).openedAt,
    )
    .not.toBeNull();
  await page.reload();
  await expect(page.getByRole('button', { name: pl.reveal })).toBeVisible();
  expect(
    (await db.person.findUniqueOrThrow({ where: { token } })).revealedAt,
  ).toBeNull();
  await expect(
    page.getByRole('tab', { name: pl.tabPrint, exact: true }),
  ).toBeDisabled();

  // A second tab opened before revealing may submit the same action later.
  const staleTab = await page.context().newPage();
  await staleTab.goto(url);
  await expect(staleTab.getByRole('button', { name: pl.reveal })).toBeVisible();

  await page.getByRole('button', { name: pl.reveal }).click();
  await expect(
    page.getByRole('heading', { name: 'Robisz prezent: Kuba' }),
  ).toBeVisible();
  const revealedAt = (await db.person.findUniqueOrThrow({ where: { token } }))
    .revealedAt;
  expect(revealedAt).not.toBeNull();
  expect(
    (await db.person.findUniqueOrThrow({ where: { token: recipientToken } }))
      .revealedAt,
  ).toBeNull();

  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Robisz prezent: Kuba' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: pl.reveal })).toHaveCount(0);
  await expect(
    page.getByText('Herbata i książka', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('tab', { name: pl.tabPrint, exact: true }),
  ).toBeEnabled();

  await staleTab.getByRole('button', { name: pl.reveal }).click();
  await expect(
    staleTab.getByRole('heading', { name: 'Robisz prezent: Kuba' }),
  ).toBeVisible();
  expect(
    (await db.person.findUniqueOrThrow({ where: { token } })).revealedAt,
  ).toEqual(revealedAt);

  // A fresh browser without cookies or local storage gets the saved result from the server.
  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(`/en/s/${token}/`);
    await expect(
      freshPage.getByRole('heading', { name: 'You’re giving a gift to: Kuba' }),
    ).toBeVisible();
    await expect(
      freshPage.getByRole('button', { name: 'Reveal who you’re giving to' }),
    ).toHaveCount(0);
    await expect(
      freshPage.getByText('Herbata i książka', { exact: true }),
    ).toBeVisible();
  } finally {
    await freshContext.close();
  }
});

test('a failed reveal can be retried without claiming it was saved', async ({
  page,
}) => {
  await page.goto(`/pl/s/${token}/`);
  await expect
    .poll(
      async () =>
        (await db.person.findUniqueOrThrow({ where: { token } })).openedAt,
    )
    .not.toBeNull();
  await page.route('**/*', async (route) => {
    if (route.request().method() === 'POST') await route.abort('failed');
    else await route.continue();
  });
  await page.getByRole('button', { name: pl.reveal }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText(pl.revealFailed);
  await expect(page.getByRole('button', { name: pl.reveal })).toBeEnabled();
  await expect(
    page.getByRole('heading', { name: 'Robisz prezent: Kuba' }),
  ).toHaveCount(0);
  expect(
    (await db.person.findUniqueOrThrow({ where: { token } })).revealedAt,
  ).toBeNull();

  await page.unroute('**/*');
  await page.getByRole('button', { name: pl.reveal }).click();
  await expect(
    page.getByRole('heading', { name: 'Robisz prezent: Kuba' }),
  ).toBeVisible();
  await expect(page.locator('p[role="alert"]')).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Robisz prezent: Kuba' }),
  ).toBeVisible();
});
