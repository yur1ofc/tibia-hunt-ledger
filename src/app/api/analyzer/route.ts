import { NextResponse } from "next/server";
import { apiError, apiUser, readJson, sameOrigin } from "@/lib/api";
import { parseAnalyzer } from "@/lib/analyzer";
import { analyzerRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Origem inválida.", 403);
  const user = await apiUser();
  if (!user) return apiError("Faça login para importar analyzers.", 401);

  const body = await readJson(request);
  const parsed = analyzerRequestSchema.safeParse(body);
  if (!parsed.success) return apiError("Envie o conteúdo do analyzer.", 422);

  const result = parseAnalyzer(parsed.data.input);
  return NextResponse.json({ ok: true, result });
}
