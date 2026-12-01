import { NextResponse } from "next/server";
import { PROTECTED_PREFIXES } from "@/lib/shared/site";

const SESSION_COOKIES = ["better-auth.session_token", "__Secure-better-auth.session_token"];

/**
 * Optimistic gate: send visitors without a session cookie to /login.
 * Authoritative checks (session validity, roles, scope) run server-side in each page and handler.
 */
export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!isProtected) return NextResponse.next();
  const hasCookie = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (!hasCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Skip API, Next internals and files; prefix filtering happens above.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|brand/|images/|robots.txt|sitemap.xml|opengraph-image).*)"],
};
