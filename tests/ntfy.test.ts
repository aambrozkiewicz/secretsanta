import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { notifyExchangeCreated } from '../lib/ntfy';

const envKeys = ['NTFY_TOPIC', 'NTFY_SERVER_URL', 'NTFY_TOKEN'] as const;
let previousEnv: (string | undefined)[];
beforeEach(() => {
  previousEnv = envKeys.map((key) => process.env[key]);
  process.env.NTFY_TOPIC = 'santa-test';
  delete process.env.NTFY_SERVER_URL;
  delete process.env.NTFY_TOKEN;
});
afterEach(() => {
  envKeys.forEach((key, index) => {
    if (previousEnv[index] === undefined) delete process.env[key];
    else process.env[key] = previousEnv[index];
  });
});

const exchange = {
  id: 'exchange-test',
  createdAt: new Date('2026-11-28T12:30:00Z'),
  locale: 'pl',
  appUrl: 'https://santa.example.com',
  people: [
    { name: 'Łucja 🎅', email: 'lucja@example.com', token: 'private-token' },
    { name: 'Paweł', email: 'pawel@example.com', recipientId: 'secret-pair' },
  ],
};

test('an empty topic disables all network calls', async (t) => {
  process.env.NTFY_TOPIC = '  ';
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Unexpected network request');
  });
  await notifyExchangeCreated(exchange);
  assert.equal(fetch.mock.callCount(), 0);
});

test('publishes Unicode participant details and metadata without private access or assignments', async (t) => {
  process.env.NTFY_TOKEN = 'test-access-token';
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('{}'),
  );
  await notifyExchangeCreated(exchange);
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments as unknown as [
    URL,
    RequestInit,
  ];
  assert.equal(url.href, 'https://ntfy.sh/');
  assert.equal(options.method, 'POST');
  assert.equal(options.redirect, 'error');
  assert.ok(options.signal instanceof AbortSignal);
  assert.equal(
    new Headers(options.headers).get('Authorization'),
    'Bearer test-access-token',
  );
  const payload = JSON.parse(String(options.body));
  assert.equal(payload.topic, 'santa-test');
  assert.equal(payload.click, exchange.appUrl);
  assert.match(payload.title, /2 osób/);
  assert.match(payload.message, /Łucja 🎅 <lucja@example.com>/);
  assert.match(payload.message, /Paweł <pawel@example.com>/);
  assert.match(payload.message, /ID losowania: exchange-test/);
  assert.match(payload.message, /13:30:00/);
  assert.match(payload.message, /Europe\/Warsaw/);
  assert.match(payload.message, /Język losowania: PL/);
  assert.match(payload.message, /Zaproszenia dodane do kolejki: 2/);
  for (const secret of [
    'private-token',
    'secret-pair',
    '/s/',
    'test-access-token',
  ])
    assert.ok(!String(options.body).includes(secret));
});

test('splits a maximum-size Unicode group into numbered messages without losing people', async (t) => {
  const people = Array.from({ length: 50 }, (_, index) => ({
    name: '🎅'.repeat(30),
    email: `${index}-${'x'.repeat(230)}@example.com`,
  }));
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('{}'),
  );
  await notifyExchangeCreated({ ...exchange, people });
  const payloads = fetch.mock.calls.map((call) => {
    const options = call.arguments[1] as RequestInit;
    assert.equal(new Headers(options.headers).get('Authorization'), null);
    return JSON.parse(String(options.body));
  });
  assert.ok(payloads.length > 1);
  for (const [index, payload] of payloads.entries()) {
    assert.ok(Buffer.byteLength(payload.message, 'utf8') <= 4096);
    assert.ok(payload.title.endsWith(`(${index + 1}/${payloads.length})`));
    assert.match(payload.message, /ID losowania: exchange-test/);
  }
  const rows = payloads.flatMap((payload) =>
    payload.message.split('\n').filter((line: string) => /^\d+\./.test(line)),
  );
  assert.deepEqual(
    rows,
    people.map(
      (person, index) => `${index + 1}. ${person.name} <${person.email}>`,
    ),
  );
});

test('participant control characters cannot forge notification rows', async (t) => {
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('{}'),
  );
  await notifyExchangeCreated({
    ...exchange,
    people: [
      { name: 'Ania\nID losowania: fake\r\n', email: 'ania@example.com' },
    ],
  });
  const payload = JSON.parse(String(fetch.mock.calls[0].arguments[1]?.body));
  assert.ok(!payload.message.includes('\nID losowania: fake'));
});

test('invalid config, HTTP failures and timeouts stay nonfatal and never log sensitive data', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('sensitive-response', { status: 503 }),
  );
  process.env.NTFY_TOPIC = 'invalid/topic';
  await notifyExchangeCreated(exchange);
  assert.equal(fetch.mock.callCount(), 0);
  process.env.NTFY_TOPIC = 'santa-test';
  process.env.NTFY_SERVER_URL = 'https://user:password@example.com';
  await notifyExchangeCreated(exchange);
  assert.equal(fetch.mock.callCount(), 0);
  process.env.NTFY_SERVER_URL = 'https://ntfy.example.com';
  await notifyExchangeCreated(exchange);
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(async () => {
    throw new DOMException('sensitive-timeout', 'TimeoutError');
  });
  await notifyExchangeCreated(exchange);
  assert.equal(warn.mock.callCount(), 4);
  for (const call of warn.mock.calls)
    assert.deepEqual(call.arguments, [
      '[ntfy] Nie udało się wysłać powiadomienia dla exchange-test.',
    ]);
});
