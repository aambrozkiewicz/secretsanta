import { test, expect } from '@playwright/test';
import { SMTPServer } from 'smtp-server';
import { createServer } from 'node:http';
const messages: { to: string; text: string }[] = [];
const alerts: { title: string; message: string }[] = [];
let failFirstAlert = true;
const ntfy = createServer((request, response) => {
  let body = '';
  request.on('data', (chunk) => (body += chunk.toString()));
  request.on('end', () => {
    alerts.push(JSON.parse(body));
    // An unavailable ntfy server must not prevent the draw or email delivery.
    response.writeHead(failFirstAlert ? 503 : 200);
    failFirstAlert = false;
    response.end('{}');
  });
});
let rejectFirst = true;
const smtp = new SMTPServer({
  authOptional: true,
  disabledCommands: ['AUTH', 'STARTTLS'],
  onData(stream, session, callback) {
    let raw = '';
    stream.on('data', (chunk) => {
      raw += chunk.toString();
    });
    stream.on('end', () => {
      if (rejectFirst) {
        rejectFirst = false;
        callback(new Error('Test: temporary SMTP failure'));
        return;
      }
      const split = raw.indexOf('\r\n\r\n');
      const headers = raw.slice(0, split);
      const body = raw.slice(split + 4);
      const text = /Content-Transfer-Encoding: base64/i.test(headers)
        ? Buffer.from(body.replace(/\s/g, ''), 'base64').toString()
        : body
            .replace(/=\r\n/g, '')
            .replace(/=([A-F0-9]{2})/gi, (_, h) =>
              String.fromCharCode(parseInt(h, 16)),
            );
      messages.push({ to: session.envelope.rcptTo[0].address, text });
      callback();
    });
  },
});
test.beforeAll(async () => {
  await new Promise<void>((resolve) => smtp.listen(2526, '127.0.0.1', resolve));
  await new Promise<void>((resolve) => ntfy.listen(2527, '127.0.0.1', resolve));
});
test.afterAll(async () => {
  await new Promise<void>((resolve) => smtp.close(resolve));
  await new Promise<void>((resolve, reject) =>
    ntfy.close((error) => (error ? reject(error) : resolve())),
  );
});

test('draw, invitations, private access, wishes and notification work together', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await expect(
    page
      .getByRole('region', { name: 'Świąteczne losowanie Secret Santa' })
      .getByRole('heading', { level: 1 }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Zorganizuj losowanie' }).click();
  await expect(page).toHaveURL('/pl/create/');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({
    path: 'test-results/create-desktop.png',
    fullPage: true,
  });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: 'test-results/create-mobile.png',
    fullPage: true,
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(
    page.getByRole('button', { name: 'Przejdź do losowania' }),
  ).toBeDisabled();
  for (const name of ['Ania', 'Kuba', 'Marta']) {
    await page.getByRole('textbox', { name: 'Imię', exact: true }).fill(name);
    await page
      .getByRole('textbox', { name: 'Adres e-mail' })
      .fill(`${name.toLowerCase()}@example.com`);
    await page.getByRole('button', { name: 'Dodaj', exact: true }).click();
  }
  await page
    .getByRole('textbox', { name: 'Imię', exact: true })
    .fill('Duplikat');
  await page
    .getByRole('textbox', { name: 'Adres e-mail' })
    .fill('ANIA@example.com');
  await page.getByRole('button', { name: 'Dodaj', exact: true }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText(
    'Ten adres jest już na liście.',
  );
  await page.getByRole('button', { name: 'Przejdź do losowania' }).click();
  await page.getByLabel('Hasło organizatora').fill('wrong');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Losuj i wyślij linki' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText(
    'Nieprawidłowe hasło',
  );
  expect(alerts).toHaveLength(0);
  await page.getByLabel('Hasło organizatora').fill('test-organizer');
  await page.getByRole('button', { name: 'Losuj i wyślij linki' }).click();
  await expect(
    page.getByRole('heading', { name: 'Sekrety są już rozdane.' }),
  ).toBeVisible({ timeout: 30000 });
  await expect(page).toHaveURL('/pl/');
  await page.goto('/pl/create/');
  await expect(page).toHaveURL('/pl/');
  await expect.poll(() => alerts.length).toBe(1);
  expect(alerts[0].message).toContain('Liczba osób: 3');
  for (const name of ['Ania', 'Kuba', 'Marta'])
    expect(alerts[0].message).toContain(
      `${name} <${name.toLowerCase()}@example.com>`,
    );
  expect(alerts[0].message).not.toContain('/s/');
  await expect(
    page.getByRole('button', { name: 'Ponów wysyłkę' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ponów wysyłkę' }).click();
  await expect.poll(() => messages.length).toBe(3);
  const invitations = messages.slice();
  const links = invitations.map((m) => ({
    to: m.to,
    url: m.text.match(/http:\/\/localhost:3100\/s\/[a-f0-9]{64}/)![0],
  }));
  expect(new Set(links.map((l) => l.url)).size).toBe(3);
  // Organizer never sees private links or assigned recipients.
  expect(await page.locator('a[href*="/s/"]').count()).toBe(0);
  await page.getByRole('button', { name: 'Odśwież status' }).click();
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Wszystkie zaproszenia' })
      .first(),
  ).toContainText('Wszystkie zaproszenia');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Sekrety są już rozdane.' }),
  ).toBeVisible();
  const privateContext = await browser.newContext({ locale: 'pl-PL' });
  await expect(
    page.getByText('Link jeszcze nieotwarty', { exact: true }),
  ).toHaveCount(3);
  await expect(
    page.getByText('List jeszcze nieuzupełniony', { exact: true }),
  ).toHaveCount(3);
  const participant = await privateContext.newPage();
  const ania = links.find((l) => l.to === 'ania@example.com')!;
  await participant.goto(ania.url);
  await expect(
    participant.getByRole('heading', { name: 'Cześć, Ania.' }),
  ).toBeVisible();
  await participant
    .getByRole('button', { name: 'Odkryj, komu robisz prezent' })
    .click();
  await expect(
    participant.getByRole('heading', { name: /Robisz prezent:/ }),
  ).not.toContainText('Ania');
  await participant
    .getByRole('tab', { name: 'Twój list', exact: true })
    .click();
  await participant
    .getByLabel('Twoja lista życzeń')
    .fill(
      'Dobra książka i herbata. https://example.com/prezent <script>alert(1)</script>',
    );
  await participant.getByRole('button', { name: 'Zapisz list' }).click();
  await expect(participant.getByRole('status')).toContainText('List zapisany');
  await page.getByRole('button', { name: 'Odśwież status' }).click();
  const aniaRow = page
    .locator('section > div')
    .filter({ has: page.getByText('ania@example.com', { exact: true }) });
  await expect(
    aniaRow.getByText('Link otwarty', { exact: true }),
  ).toBeVisible();
  await expect(
    aniaRow.getByText('List zapisany', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Link jeszcze nieotwarty', { exact: true }),
  ).toHaveCount(2);
  await expect(page.getByText(/Dobra książka/)).toHaveCount(0);
  await expect.poll(() => messages.length).toBe(4);
  await page.getByRole('button', { name: 'Odśwież status' }).click();
  await expect(page.getByText('Wysłane zaproszenia: 3 z 3')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: 'test-results/organizer-mobile.png',
    fullPage: true,
  });
  expect(messages[3].to).not.toBe('ania@example.com');
  const santaLink = links.find((l) => l.to === messages[3].to)!;
  expect(messages[3].text).toContain(santaLink.url);
  await participant.getByRole('button', { name: 'Zapisz list' }).click();
  await expect(participant.getByRole('status')).toContainText('już zapisany');
  expect(messages.length).toBe(4);
  await participant.reload();
  await expect(
    participant.getByRole('heading', { name: /Robisz prezent:/ }),
  ).toBeVisible();
  await participant
    .getByRole('tab', { name: 'Twój list', exact: true })
    .click();
  await expect(participant.getByLabel('Twoja lista życzeń')).toHaveValue(
    /Dobra książka/,
  );
  const santa = await privateContext.newPage();
  await santa.goto(santaLink.url);
  await santa
    .getByRole('button', { name: 'Odkryj, komu robisz prezent' })
    .click();
  await expect(
    santa.getByRole('heading', { name: 'Robisz prezent: Ania' }),
  ).toBeVisible();
  await expect(
    santa.getByRole('link', { name: 'https://example.com/prezent' }),
  ).toBeVisible();
  await expect(
    santa.getByText('<script>alert(1)</script>', { exact: false }),
  ).toBeVisible();
  await participant.setViewportSize({ width: 375, height: 812 });
  await expect(participant.locator('body')).toHaveCSS(
    'font-family',
    /Noto Sans/,
  );
  expect(
    await participant.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await participant.screenshot({
    path: 'test-results/participant-mobile.png',
    fullPage: true,
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({
    path: 'test-results/organizer-desktop.png',
    fullPage: true,
  });
  await santa.goto('/s/' + '0'.repeat(64));
  await expect(
    santa.getByRole('heading', { name: 'Ten sekret jest poza zasięgiem.' }),
  ).toBeVisible();
  await privateContext.close();
  // Retrying invitations, refreshing and saving wishes never create draw alerts.
  expect(alerts).toHaveLength(1);
});

test('English URL overrides the browser for the draw, actions, private pages and queued emails', async ({
  browser,
}) => {
  messages.length = 0;
  alerts.length = 0;
  rejectFirst = true;
  const english = await browser.newContext({ locale: 'pl-PL' });
  const page = await english.newPage();
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Secret Santa — little secrets, lots of joy');
  await expect(
    page.getByRole('heading', { name: /The Christmas/ }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Organize a draw' }).click();
  await expect(page).toHaveURL('/en/create/');
  for (const name of ['Alex', 'Sam']) {
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill(name);
    await page
      .getByRole('textbox', { name: 'Email address' })
      .fill(`${name.toLowerCase()}@example.com`);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  }
  await page
    .getByRole('textbox', { name: 'Name', exact: true })
    .fill('Duplicate');
  await page
    .getByRole('textbox', { name: 'Email address' })
    .fill('ALEX@example.com');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText(
    'This email address is already on the list.',
  );
  await page.getByRole('button', { name: 'Continue to the draw' }).click();
  await expect(page.getByText(/We’ll draw names for 2 people/)).toBeVisible();
  await page.getByLabel('Organizer password').fill('wrong');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Draw names and send links' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText(
    'Incorrect organizer password.',
  );
  await page.getByLabel('Organizer password').fill('test-organizer');
  await page.getByRole('button', { name: 'Draw names and send links' }).click();
  await expect(
    page.getByRole('heading', { name: 'The secrets have been shared.' }),
  ).toBeVisible({ timeout: 30000 });
  await expect.poll(() => alerts.length).toBe(1);
  expect(alerts[0].message).toContain('Język losowania: EN');
  await page.getByRole('button', { name: 'Retry sending' }).click();
  await expect.poll(() => messages.length).toBe(2);
  for (const message of messages) {
    expect(message.text).toContain('lang="en"');
    expect(message.text).toContain('Discover your draw');
    expect(message.text).toContain('Your Secret Santa draw is ready.');
  }
  const links = messages.map((message) => ({
    to: message.to,
    url: message.text.match(/http:\/\/localhost:3100\/s\/[a-f0-9]{64}/)![0],
  }));
  const alex = await english.newPage();
  await alex.goto(
    links
      .find((link) => link.to === 'alex@example.com')!
      .url.replace('/s/', '/en/s/'),
  );
  await expect(alex.getByRole('heading', { name: 'Hi, Alex.' })).toBeVisible();
  await alex
    .getByRole('button', { name: 'Reveal who you’re giving to' })
    .click();
  await expect(
    alex.getByRole('heading', { name: 'You’re giving a gift to: Sam' }),
  ).toBeVisible();
  const polish = await browser.newContext({ locale: 'pl-PL' });
  const sam = await polish.newPage();
  await sam.goto(links.find((link) => link.to === 'sam@example.com')!.url);
  await expect(sam.getByRole('heading', { name: 'Cześć, Sam.' })).toBeVisible();
  // Saving a list also records the participant's language before notifying their Santa.
  await sam.getByRole('tab', { name: 'Twój list', exact: true }).click();
  await sam.getByLabel('Twoja lista życzeń').fill('Herbata i książka');
  await sam.getByRole('button', { name: 'Zapisz list' }).click();
  await expect(sam.getByRole('status')).toContainText('List zapisany');
  await expect.poll(() => messages.length).toBe(3);
  expect(messages[2].to).toBe('alex@example.com');
  expect(messages[2].text).toContain('lang="en"');
  expect(messages[2].text).toContain('Read the wish list');
  await alex.getByRole('tab', { name: 'Your letter', exact: true }).click();
  await alex.getByLabel('Your wish list').fill('A good book');
  await alex.getByRole('button', { name: 'Save wish list' }).click();
  await expect(alex.getByRole('status')).toContainText('Wish list saved.');
  await expect.poll(() => messages.length).toBe(4);
  expect(messages[3].to).toBe('sam@example.com');
  expect(messages[3].text).toContain('lang="pl"');
  await alex.getByRole('button', { name: 'Save wish list' }).click();
  await expect(alex.getByRole('status')).toHaveText(
    'Your wish list is already saved.',
  );
  await page.getByRole('button', { name: 'Refresh status' }).click();
  await expect(page.getByText('Invitations sent: 2 of 2')).toBeVisible();
  await alex.setViewportSize({ width: 375, height: 812 });
  expect(
    await alex.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await alex.goto('/en/s/' + '0'.repeat(64));
  await expect(
    alex.getByRole('heading', { name: 'This secret is out of reach.' }),
  ).toBeVisible();
  await alex.goto('/en/missing');
  await expect(alex.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    alex.getByRole('heading', { name: 'This secret is out of reach.' }),
  ).toBeVisible();
  await english.close();
  await polish.close();
});

test('browser redirects, explicit URLs and language switcher preserve navigation', async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('/pl');
  await expect(page).toHaveURL(/\/pl\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('link', { name: 'Organize a draw' }).click();
  await expect(page).toHaveURL('/en/create/');
  await page.getByRole('link', { name: 'Polski', exact: true }).click();
  await expect(page).toHaveURL('/pl/create/');
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL('/en/create/');
  await expect(
    page.getByRole('textbox', { name: 'Email address' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'English', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await page.goto('/s/' + '0'.repeat(64) + '?source=mail');
  await expect(page).toHaveURL(
    new RegExp('/en/s/' + '0'.repeat(64) + '/\\?source=mail$'),
  );
  await expect(
    page.getByRole('heading', { name: 'This secret is out of reach.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Polski', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/pl/s/' + '0'.repeat(64) + '/$'));
  await expect(
    page.getByRole('heading', { name: 'Ten sekret jest poza zasięgiem.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Strona główna' }).click();
  await expect(page).toHaveURL(/\/pl\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await context.close();
});
