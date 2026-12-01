import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiUser, readJson, sameOrigin } from "@/lib/api";
import { sessionVisibilitySchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;
  const body = await readJson(request);
  const parsed = sessionVisibilitySchema.safeParse(body);
  if (!parsed.success) return apiError("Visibilidade inválida.", 422);

  const existing = await db.huntSession.findFirst({ where: { id, userId: user.id } });
  if (!existing) return apiError("Sessão não encontrada.", 404);

  await db.huntSession.update({
    where: { id },
    data: { visibility: parsed.data.visibility },
  });

  return NextResponse.json({ ok: true, visibility: parsed.data.visibility });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;
  const existing = await db.huntSession.findFirst({ where: { id, userId: user.id } });
  if (!existing) return apiError("Sessão não encontrada.", 404);

  await db.huntSession.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
