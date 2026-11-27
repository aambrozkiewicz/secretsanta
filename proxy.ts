import { NextResponse, type NextRequest } from 'next/server';
import {
  detectLocale,
  isLocale,
  localeFromPath,
  localizedPath,
} from './lib/i18n';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const locale = localeFromPath(pathname);
  // Static assets keep their original addresses. Never trust a client-supplied locale header.
  const asset = pathname.startsWith('/_next/') || /\.[^/]+$/.test(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('x-santa-locale');
  if (locale) requestHeaders.set('x-santa-locale', locale);
  let response: NextResponse;
  if (!locale && !asset) {
    const url = new URL(request.url);
    const preferred = detectLocale(request.headers.get('accept-language'));
    url.pathname = localizedPath(pathname, preferred);
    response = NextResponse.redirect(url);
    response.headers.set('Vary', 'Accept-Language');
    response.headers.set('Cache-Control', 'private, no-store');
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  const segments = pathname.split('/');
  if (segments[1] === 's' || (isLocale(segments[1]) && segments[2] === 's'))
    response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
