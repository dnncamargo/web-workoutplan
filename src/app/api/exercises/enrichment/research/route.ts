import {
  validateExerciseResearchRequest,
  type ExerciseResearchRequest,
} from "@/features/enrichment/domain/model";
import { authenticateOwnerRequest } from "@/features/auth/server/server-auth";
import {
  OpenRouterResearchError,
  runExerciseResearch,
} from "@/features/enrichment/server/openrouter-research";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = 16_384;

function jsonError(message: string, status: number): Response {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request): Promise<Response> {
  const authentication = await authenticateOwnerRequest(request);
  if (!authentication.ok) {
    if (authentication.status === 503) {
      return jsonError("A autenticação server-side ainda não está configurada.", 503);
    }
    return jsonError("Não autorizado.", authentication.status);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    return jsonError("A solicitação excede o tamanho permitido.", 413);
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
      return jsonError("A solicitação excede o tamanho permitido.", 413);
    }
    body = JSON.parse(rawBody) as unknown;
  } catch {
    return jsonError("O corpo da solicitação deve ser JSON válido.", 400);
  }

  const errors = validateExerciseResearchRequest(body);
  if (errors.length > 0) {
    return jsonError("Informe um identificador e um nome válidos para o exercício.", 400);
  }

  const requestData = body as ExerciseResearchRequest;
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_MODEL?.trim() || "deepseek/deepseek-v4.1-flash-1214";
  if (!apiKey) return jsonError("A integração de pesquisa ainda não está configurada.", 503);

  try {
    const dossier = await runExerciseResearch({ request: requestData, apiKey, model });
    return Response.json(
      { dossier },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof OpenRouterResearchError) {
      if (error.kind === "configuration") return jsonError("A integração de pesquisa não está configurada.", 503);
      if (error.kind === "timeout") return jsonError("A pesquisa excedeu o tempo permitido. Tente novamente mais tarde.", 504);
      if (error.kind === "invalid_response") return jsonError("A pesquisa retornou um resultado que não pôde ser validado.", 502);
    }
    return jsonError("Não foi possível concluir a pesquisa do exercício.", 502);
  }
}
