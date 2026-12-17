import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { assertPermission, requireUser } from "@/lib/auth/guard";
import { assertCsrf } from "@/lib/csrf";
import { AppError } from "@/lib/errors";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import type { SessionUser } from "@/types/auth";

type RouteContext<P> = { params: Promise<P> };

export type ApiHandlerArgs<P> = {
  req: NextRequest;
  user: SessionUser | null;
  params: P;
};

export type ApiOptions = {
  auth?: boolean;
  permission?: string;
  csrf?: boolean;
  rateLimit?: { limit: number; windowMs: number; key?: string };
};

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, data }, init);
}

export function created<T>(data: T) {
  return NextResponse.json({ success: true, data }, { status: 201 });
}

export function fail(message: string, status = 400, code = "ERROR", details?: unknown) {
  return NextResponse.json({ success: false, error: { message, code, details } }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return fail(error.message, error.status, error.code, error.details);
  }
  if (error instanceof ZodError) {
    return fail("Data tidak valid.", 422, "VALIDATION_ERROR", error.flatten().fieldErrors);
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return fail("Data dengan nilai unik tersebut sudah digunakan.", 409, "DUPLICATE", error.meta);
    }
    if (error.code === "P2025") {
      return fail("Data tidak ditemukan.", 404, "NOT_FOUND");
    }
    if (error.code === "P2003") {
      return fail("Data masih direferensikan oleh data lain.", 409, "FOREIGN_KEY_CONSTRAINT");
    }
  }
  console.error("[api] unhandled error:", error);
  return fail("Terjadi kesalahan pada server.", 500, "INTERNAL_ERROR");
}

export function withApi<P = Record<string, string>>(
  handler: (args: ApiHandlerArgs<P>) => Promise<Response> | Response,
  options: ApiOptions = {}
) {
  return async (req: NextRequest, ctx: RouteContext<P>): Promise<Response> => {
    try {
      const method = req.method.toUpperCase();
      const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);

      if (isMutation && options.csrf !== false) {
        assertCsrf(req);
      }

      if (options.rateLimit) {
        const key = `${options.rateLimit.key ?? req.nextUrl.pathname}:${clientIp(req)}`;
        const result = rateLimit(key, options.rateLimit.limit, options.rateLimit.windowMs);
        if (!result.success) {
          return NextResponse.json(
            {
              success: false,
              error: {
                message: `Terlalu banyak permintaan. Coba lagi dalam ${result.retryAfterSeconds} detik.`,
                code: "RATE_LIMITED",
              },
            },
            { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } }
          );
        }
      }

      let user: SessionUser | null = null;
      if (options.auth !== false) {
        user = await requireUser();
        if (options.permission) assertPermission(user, options.permission);
      }

      const rawParams = (ctx as RouteContext<P> | undefined)?.params;
      const params = (rawParams ? await rawParams : {}) as P;
      return await handler({ req, user, params });
    } catch (error) {
      return handleApiError(error);
    }
  };
}

/** Narrow the nullable user for handlers registered with auth (default). */
export function ensureAuth(user: SessionUser | null): SessionUser {
  if (!user) throw new AppError("Anda harus masuk terlebih dahulu.", 401, "UNAUTHORIZED");
  return user;
}

export async function parseJson<T>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new AppError("Body JSON tidak valid.", 400, "INVALID_JSON");
  }
}

export function getPagination(searchParams: URLSearchParams) {
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 20)));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}
