import 'server-only';
import { headers } from 'next/headers';
import { detectLocale, dictionaries, isLocale } from './index';

export async function getLocale() {
  const requestHeaders = await headers();
  const explicit = requestHeaders.get('x-santa-locale') ?? undefined;
  return isLocale(explicit)
    ? explicit
    : detectLocale(requestHeaders.get('accept-language'));
}

export async function getTranslations() {
  return dictionaries[await getLocale()];
}
