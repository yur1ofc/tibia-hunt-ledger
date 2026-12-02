import { NextResponse } from "next/server";
import { apiError, apiUser, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { CharacterStoreError, createCharacter, getCharactersBasic } from "@/lib/characters-store";
import { characterSchema } from "@/lib/validation";

export async function GET() {
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);
  const characters = await getCharactersBasic(user.id);
  return NextResponse.json({ ok: true, characters });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const body = await readJson(request);
  const parsed = characterSchema.safeParse(body);
  if (!parsed.success) return apiValidationError(parsed.error);

  try {
    const character = await createCharacter(user.id, parsed.data);
    return NextResponse.json({ ok: true, character });
  } catch (error) {
    if (error instanceof CharacterStoreError) {
      if (error.code === "duplicate_name") {
        return apiError(error.message, 409, {
          errors: { name: "Nome já usado por outro personagem seu." },
        });
      }
      if (error.code === "unavailable") return apiError(error.message, 503);
      return apiError(error.message, 404);
    }
    console.error("[/api/characters] POST falhou:", error);
    return apiError("Não foi possível salvar o personagem. Tente novamente.", 500);
  }
}
