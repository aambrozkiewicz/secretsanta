import { test, expect } from '@playwright/test';

test('Pulse tracks valid participant additions and draw submissions without personal data', async ({
  page,
}) => {
  await page.route('https://pulse.ambrozkiewicz.com/**', async (route) => {
    await route.fulfill({
      contentType: 'application/javascript',
      body: `
        const events = [];
        document.body.dataset.pulseEvents = JSON.stringify(events);
        window.analytics = { track(name, properties) {
          events.push({ name, properties });
          document.body.dataset.pulseEvents = JSON.stringify(events);
        }};
      `,
    });
  });
  await page.goto('/pl/');
  await expect(
    page.getByRole('textbox', { name: 'Imię', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('link', { name: 'Zorganizuj losowanie' }).click();
  await expect(page).toHaveURL('/pl/create/');
  const body = page.locator('body');
  await expect(body).toHaveAttribute('data-pulse-events', '[]');

  for (const name of ['Ania', 'Kuba']) {
    await page.getByRole('textbox', { name: 'Imię', exact: true }).fill(name);
    await page
      .getByRole('textbox', { name: 'Adres e-mail' })
      .fill(`${name}@example.com`);
    await page.getByRole('button', { name: 'Dodaj', exact: true }).click();
  }
  const additions = [
    { name: 'participant_added', properties: { participant_count: 1 } },
    { name: 'participant_added', properties: { participant_count: 2 } },
  ];
  await expect(body).toHaveAttribute(
    'data-pulse-events',
    JSON.stringify(additions),
  );

  await page
    .getByRole('textbox', { name: 'Imię', exact: true })
    .fill('Duplikat');
  await page
    .getByRole('textbox', { name: 'Adres e-mail' })
    .fill('ANIA@example.com');
  await page.getByRole('button', { name: 'Dodaj', exact: true }).click();
  await expect(page.locator('p[role="alert"]')).toContainText(
    'Ten adres jest już na liście.',
  );
  await expect(body).toHaveAttribute(
    'data-pulse-events',
    JSON.stringify(additions),
  );

  await page.getByRole('button', { name: 'Przejdź do losowania' }).click();
  await page.getByLabel('Hasło organizatora').fill('test-organizer');
  await page.getByRole('button', { name: 'Losuj i wyślij linki' }).click();
  // Native form validation blocks submission until the list is confirmed.
  await expect(body).toHaveAttribute(
    'data-pulse-events',
    JSON.stringify(additions),
  );
  await page.getByRole('checkbox').check();
  await page.route('**/pl/create/', async (route) => {
    if (route.request().method() === 'POST') await route.abort('failed');
    else await route.continue();
  });
  await page.getByRole('button', { name: 'Losuj i wyślij linki' }).click();
  await expect(body).toHaveAttribute(
    'data-pulse-events',
    JSON.stringify([
      ...additions,
      { name: 'draw_submitted', properties: { participant_count: 2 } },
    ]),
  );
  await expect(page.locator('p[role="alert"]')).toBeVisible();
});
