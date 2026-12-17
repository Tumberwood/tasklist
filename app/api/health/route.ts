import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const rows = await prisma.$queryRaw<Array<{ version: string }>>`SELECT VERSION() as version`;
    return NextResponse.json({
      success: true,
      data: {
        status: "ok",
        database: "connected",
        version: rows[0]?.version ?? "unknown",
        time: new Date().toISOString(),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { message: "Database unavailable", code: "DB_DOWN" } },
      { status: 503 }
    );
  }
}
