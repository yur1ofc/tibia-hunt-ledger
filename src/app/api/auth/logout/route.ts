import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { apiError, sameOrigin } from "@/lib/api";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  await destroySession();
  return NextResponse.json({ ok: true });
}
