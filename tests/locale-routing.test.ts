import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { proxy } from '../proxy';

function request(path: string, language: string, localeHeader = 'pl') {
  return new NextRequest(`https://santa.example${path}`, {
    headers: { 'accept-language': language, 'x-santa-locale': localeHeader },
  });
}

test('legacy paths redirect by browser preference while preserving tokens and query strings', () => {
  for (const path of ['/', '/s/token?source=mail']) {
    const response = proxy(request(path, 'en-GB,en;q=0.9'));
    assert.equal(response.status, 307);
    assert.equal(
      response.headers.get('location'),
      `https://santa.example/en${path === '/' ? '/' : '/s/token/?source=mail'}`,
    );
    assert.equal(response.headers.get('vary'), 'Accept-Language');
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
  }
});

test('explicit prefixes override browser and client-supplied headers, including private pages', () => {
  const response = proxy(request('/en/s/token', 'pl-PL'));
  assert.equal(response.headers.get('location'), null);
  assert.equal(
    response.headers.get('x-middleware-request-x-santa-locale'),
    'en',
  );
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  const polish = proxy(request('/pl/', 'en-US', 'en'));
  assert.equal(polish.headers.get('x-middleware-request-x-santa-locale'), 'pl');
});

test('assets are not redirected and an untrusted locale header is removed', () => {
  const response = proxy(request('/gift.svg', 'en-US'));
  assert.equal(response.headers.get('location'), null);
  assert.equal(
    response.headers.get('x-middleware-request-x-santa-locale'),
    null,
  );
});
