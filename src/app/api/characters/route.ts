import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiUser, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { characterSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const body = await readJson(request);
  const parsed = characterSchema.safeParse(body);
  if (!parsed.success) return apiValidationError(parsed.error);

  const data = parsed.data;
  const existing = await db.character.findFirst({
    where: { userId: user.id, name: data.name },
    select: { id: true },
  });
  if (existing) {
    return apiError("Você já tem um personagem com esse nome.", 409, {
      errors: { name: "Nome já usado por outro personagem seu." },
    });
  }

  const character = await db.character.create({
    data: {
      userId: user.id,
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
    select: { id: true, name: true },
  });

  return NextResponse.json({ ok: true, character });
}
