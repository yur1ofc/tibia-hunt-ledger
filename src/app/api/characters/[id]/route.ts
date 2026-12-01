import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiUser, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { characterSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;
  const existing = await db.character.findFirst({ where: { id, userId: user.id }, select: { id: true } });
  if (!existing) return apiError("Personagem não encontrado.", 404);

  const body = await readJson(request);
  const parsed = characterSchema.safeParse(body);
  if (!parsed.success) return apiValidationError(parsed.error);

  const data = parsed.data;
  const duplicate = await db.character.findFirst({
    where: { userId: user.id, name: data.name, id: { not: id } },
    select: { id: true },
  });
  if (duplicate) return apiError("Já existe outro personagem com esse nome.", 409);

  await db.character.update({
    where: { id },
    data: {
      name: data.name,
      vocation: data.vocation,
      level: data.level,
      melee: data.melee,
      distance: data.distance,
      magicLevel: data.magicLevel,
      shielding: data.shielding,
      promoted: data.promoted,
      accountType: data.accountType,
      world: data.world.trim(),
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;
  const existing = await db.character.findFirst({
    where: { id, userId: user.id },
    include: { _count: { select: { huntSessions: true } } },
  });
  if (!existing) return apiError("Personagem não encontrado.", 404);

  if (existing._count.huntSessions > 0) {
    return apiError(
      "Este personagem tem sessões registradas. Apague as sessões antes de removê-lo.",
      409,
    );
  }

  await db.character.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
