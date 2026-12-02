import { NextResponse } from "next/server";
import { apiError, apiUser, apiValidationError, readJson, sameOrigin } from "@/lib/api";
import { CharacterStoreError, deleteCharacter, updateCharacter } from "@/lib/characters-store";
import { characterSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;

  const body = await readJson(request);
  const parsed = characterSchema.safeParse(body);
  if (!parsed.success) return apiValidationError(parsed.error);

  try {
    await updateCharacter(user.id, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof CharacterStoreError) {
      if (error.code === "duplicate_name") return apiError(error.message, 409);
      if (error.code === "unavailable") return apiError(error.message, 503);
      return apiError(error.message, 404);
    }
    console.error(`[/api/characters/${id}] PATCH falhou:`, error);
    return apiError("Não foi possível salvar as alterações. Tente novamente.", 500);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login.", 401);

  const { id } = await context.params;

  try {
    await deleteCharacter(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof CharacterStoreError) {
      if (error.code === "has_sessions") return apiError(error.message, 409);
      if (error.code === "unavailable") return apiError(error.message, 503);
      return apiError(error.message, 404);
    }
    console.error(`[/api/characters/${id}] DELETE falhou:`, error);
    return apiError("Não foi possível remover o personagem. Tente novamente.", 500);
  }
}
