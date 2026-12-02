import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { apiError, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);

  const body = await readJson(request);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return apiValidationError(parsed.error);

  const { name, email, password } = parsed.data;

  // Sem banco relacional (ex.: produção na Vercel), o cadastro por e-mail/senha
  // não está disponível — nesse ambiente o acesso é via Google (Firebase Auth).
  if (!isDatabaseConfigured) {
    return apiError(
      "Neste ambiente o cadastro é feito com sua conta Google (botão acima).",
      503,
      { errors: { email: "Use o login com Google neste ambiente." } },
    );
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return apiError("Este e-mail já está cadastrado.", 409, { errors: { email: "E-mail já cadastrado." } });
  }

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash,
      characters: {
        create: {
          name: name.split(" ")[0],
          vocation: "KNIGHT",
          level: 1,
          accountType: "PREMIUM",
        },
      },
    },
    select: { id: true, name: true, email: true },
  });

  await createSession(user.id);

  return NextResponse.json({ ok: true, user });
}
