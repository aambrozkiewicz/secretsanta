import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLocale, dictionaries, format } from '../lib/i18n';

test('browser preferences select supported languages by quality and regional tag', () => {
  for (const [header, expected] of [
    ['pl-PL,pl;q=0.9,en;q=0.8', 'pl'],
    ['en-US,en;q=0.9,pl;q=0.8', 'en'],
    ['en-GB;q=0.4,pl-PL;q=0.9', 'pl'],
    ['de-DE,pl;q=0.8,en;q=0.7', 'pl'],
    ['PL-pl; q=0.9,en;q=0.8', 'pl'],
    ['pl;q=0,en;q=0.5', 'en'],
    ['pl;q=invalid,en;q=0.5', 'en'],
    ['pl;q=2,en;q=0.5', 'en'],
    ['fr-FR,de;q=0.8', 'en'],
    ['*', 'en'],
    ['', 'pl'],
    [null, 'pl'],
  ] as const) {
    assert.equal(detectLocale(header), expected, String(header));
  }
});

test('translations have matching keys and interpolation values in both languages', () => {
  assert.deepEqual(
    Object.keys(dictionaries.en).sort(),
    Object.keys(dictionaries.pl).sort(),
  );
  for (const key of Object.keys(
    dictionaries.pl,
  ) as (keyof typeof dictionaries.pl)[]) {
    const placeholders = (text: string) =>
      [...text.matchAll(/\{\w+\}/g)].map(([value]) => value).sort();
    assert.deepEqual(
      placeholders(dictionaries.en[key]),
      placeholders(dictionaries.pl[key]),
      key,
    );
  }
  assert.equal(
    format(dictionaries.en.greeting, { name: 'Ania {url}' }),
    'Hi, Ania {url}.',
  );
  assert.equal(
    format(dictionaries.pl.sentCount, { sent: 2, total: 3 }),
    'Wysłane zaproszenia: 2 z 3',
  );
});

test('language prefixes match complete segments and preserve private paths when switching', async () => {
  const { localeFromPath, localizedPath } = await import('../lib/i18n');
  assert.equal(localeFromPath('/en/s/token'), 'en');
  assert.equal(localeFromPath('/pl/'), 'pl');
  assert.equal(localeFromPath('/english'), null);
  assert.equal(localeFromPath('/s/token'), null);
  assert.equal(localizedPath('/en/s/token', 'pl'), '/pl/s/token/');
  assert.equal(localizedPath('/pl', 'en'), '/en/');
  assert.equal(localizedPath('/', 'en'), '/en/');
});
