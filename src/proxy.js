import { NextResponse } from 'next/server';
import { verifyToken } from './lib/token';
import { CONFIG } from './lib/config';
import { evaluateProxyAccess } from './lib/routeGuard';

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(CONFIG.JWT_COOKIE_NAME)?.value;
  const payload = token ? await verifyToken(token) : null;

  const decision = evaluateProxyAccess({ pathname, search, payload });
  if (decision.action === 'redirect') {
    return NextResponse.redirect(new URL(decision.location, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)'],
};
