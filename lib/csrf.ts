import { timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { CSRF_COOKIE, CSRF_HEADER } from "@/lib/auth/session";
import { ForbiddenError } from "@/lib/errors";

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

function normalizeHost(host: string) {
  return host.trim().toLowerCase().replace(/:\d+$/, (port) => port);
}

function allowedHosts(req: NextRequest) {
  const hosts = new Set<string>();
  const requestHost = req.headers.get("host") || req.nextUrl.host;
  if (requestHost) hosts.add(normalizeHost(requestHost));
  if (req.nextUrl.host) hosts.add(normalizeHost(req.nextUrl.host));
  if (process.env.APP_URL) {
    try {
      hosts.add(normalizeHost(new URL(process.env.APP_URL).host));
    } catch {
      // ignore malformed APP_URL; host header still applies
    }
  }
  return hosts;
}

/**
 * Double-submit CSRF protection. Middleware issues a readable random token
 * cookie; every mutating request must echo it in the X-CSRF-Token header.
 * Origin/Referer is checked as a second layer.
 */
export function assertCsrf(req: NextRequest) {
  const cookieToken = req.cookies.get(CSRF_COOKIE)?.value;
  const headerToken = req.headers.get(CSRF_HEADER);

  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    throw new ForbiddenError("CSRF token tidak valid. Muat ulang halaman lalu coba lagi.");
  }

  const origin = req.headers.get("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = normalizeHost(new URL(origin).host);
    } catch {
      throw new ForbiddenError("Origin request tidak valid.");
    }
    if (!allowedHosts(req).has(originHost)) {
      throw new ForbiddenError("Origin request tidak diizinkan.");
    }
  }
}

export function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin") || req.headers.get("referer");
  if (!origin) return;
  let originHost: string;
  try {
    originHost = normalizeHost(new URL(origin).host);
  } catch {
    throw new ForbiddenError("Origin request tidak valid.");
  }
  if (!allowedHosts(req).has(originHost)) {
    throw new ForbiddenError("Origin request tidak diizinkan.");
  }
}
