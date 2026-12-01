import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { getCurrentUser, type SessionUser } from "./auth";
import { fieldErrors } from "./validation";

export function apiError(message: string, status = 400, extra?: Record<string, unknown>): NextResponse {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function apiValidationError(error: ZodError): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Verifique os campos destacados.", errors: fieldErrors(error) },
    { status: 422 },
  );
}

export async function apiUser(): Promise<SessionUser | null> {
  return getCurrentUser();
}

/**
 * Defesa CSRF básica: requisições de navegador com Origin divergente são recusadas.
 * Clientes sem Origin (curl/server-side) seguem permitidos.
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const host = request.headers.get("host");
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
