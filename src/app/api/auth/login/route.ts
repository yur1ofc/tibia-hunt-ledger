import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { apiError, readJson, sameOrigin } from "@/lib/api";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);

  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return apiError("Informe e-mail e senha válidos.", 422);

  const { email, password } = parsed.data;

  // Sem banco relacional (ex.: produção na Vercel), o login por e-mail/senha não
  // está disponível — nesse ambiente o acesso é via Google (Firebase Auth).
  if (!isDatabaseConfigured) {
    return apiError("Neste ambiente, entre com sua conta Google (botão acima).", 503);
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user) return apiError("E-mail ou senha incorretos.", 401);

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return apiError("E-mail ou senha incorretos.", 401);

  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}
