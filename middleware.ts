import { NextResponse, type NextRequest } from "next/server";
import { CSRF_COOKIE, SESSION_COOKIE } from "@/lib/auth/session";

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

const PUBLIC_PATHS = [
  "/manifest.webmanifest",
  "/manifest.json",
  "/sw.js",
  "/icons/",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/health",
];

function isPublic(pathname: string) {
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p))) return true;
  if (pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/favicon")) return true;
  if (pathname.startsWith("/icons/")) return true;
  return false;
}

function isAuthPagePath(pathname: string) {
  return AUTH_PAGES.some((p) => pathname === p);
}

function sanitizeNext(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  // Block nested/self redirects to auth pages (prevents /login?next=/login?... loops).
  const pathOnly = value.split("?")[0] ?? value;
  if (AUTH_PAGES.some((p) => pathOnly === p)) return null;
  // Avoid absurdly long nested chains.
  if (value.length > 512) return null;
  return value;
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get(SESSION_COOKIE)?.value);
  const isAuthPage = isAuthPagePath(pathname);
  const isApi = pathname.startsWith("/api/");

  let response: NextResponse;

  if (!hasSession && !isApi && !isPublic(pathname) && !isAuthPage && pathname !== "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const next = sanitizeNext(`${pathname}${search}`);
    if (next) url.searchParams.set("next", next);
    response = NextResponse.redirect(url);
  } else if (hasSession && isAuthPage) {
    const next = sanitizeNext(req.nextUrl.searchParams.get("next"));
    response = NextResponse.redirect(new URL(next ?? "/dashboard", req.url));
  } else if (pathname === "/") {
    response = NextResponse.redirect(new URL(hasSession ? "/dashboard" : "/login", req.url));
  } else if (!hasSession && isAuthPage) {
    // Break existing redirect loops like /login?next=/login?next=...
    const rawNext = req.nextUrl.searchParams.get("next");
    if (rawNext && !sanitizeNext(rawNext)) {
      const url = req.nextUrl.clone();
      url.search = "";
      response = NextResponse.redirect(url);
    } else {
      response = NextResponse.next();
    }
  } else {
    response = NextResponse.next();
  }

  if (!req.cookies.get(CSRF_COOKIE)?.value) {
    response.cookies.set(CSRF_COOKIE, crypto.randomUUID(), {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/).*)"],
};
