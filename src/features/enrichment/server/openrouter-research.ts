import {
  createExerciseResearchDossier,
  RESEARCH_PROMPT_VERSION,
  RESEARCH_OUTPUT_LIMITS,
  validateResearchAgentOutput,
  type ExerciseResearchDossier,
  type ExerciseResearchRequest,
  type ResearchAgentOutput,
  type ResearchSourceCitation,
} from "../domain/model.ts";

const OPENROUTER_RESPONSES_URL = "https://openrouter.ai/api/v1/responses";
const MAX_OUTPUT_TOKENS = 8_000;

const outputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "claims", "mediaCandidates", "limitations"],
  properties: {
    summary: { type: "string", maxLength: RESEARCH_OUTPUT_LIMITS.summaryChars },
    claims: {
      type: "array",
      maxItems: RESEARCH_OUTPUT_LIMITS.claims,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["topic", "statement", "evidenceSummary", "confidence", "sourceUrls"],
        properties: {
          topic: { type: "string", enum: ["execution", "musculature", "joints", "biomechanics", "safety"] },
          statement: { type: "string", maxLength: RESEARCH_OUTPUT_LIMITS.statementChars },
          evidenceSummary: { type: "string", maxLength: RESEARCH_OUTPUT_LIMITS.evidenceSummaryChars },
          confidence: { type: "string", enum: ["low", "medium", "high"] },
          sourceUrls: {
            type: "array",
            items: { type: "string", maxLength: 2048 },
            maxItems: RESEARCH_OUTPUT_LIMITS.sourcesPerClaim,
          },
        },
      },
    },
    mediaCandidates: {
      type: "array",
      maxItems: RESEARCH_OUTPUT_LIMITS.mediaCandidates,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "title", "url", "sourceUrl"],
        properties: {
          kind: { type: "string", enum: ["image", "video"] },
          title: { type: "string", maxLength: RESEARCH_OUTPUT_LIMITS.mediaTitleChars },
          url: { type: "string", maxLength: 2048 },
          sourceUrl: { type: "string", maxLength: 2048 },
        },
      },
    },
    limitations: {
      type: "array",
      maxItems: RESEARCH_OUTPUT_LIMITS.limitations,
      items: { type: "string", maxLength: RESEARCH_OUTPUT_LIMITS.limitationChars },
    },
  },
} as const;

interface OpenRouterAnnotation {
  type?: string;
  url?: string;
  title?: string;
  content?: string;
}

interface OpenRouterUsage {
  input_tokens?: number;
  output_tokens?: number;
  server_tool_use_details?: { web_search_requests?: number };
}

interface OpenRouterResponse {
  status?: string;
  incomplete_details?: { reason?: string } | null;
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      annotations?: OpenRouterAnnotation[];
    }>;
  }>;
  usage?: OpenRouterUsage;
  error?: { message?: string; code?: string | number; type?: string };
}

export interface OpenRouterResearchDiagnostics {
  stage:
    | "configuration"
    | "network_timeout"
    | "network_error"
    | "provider_http_error"
    | "incomplete_response"
    | "unexpected_response_status"
    | "empty_output"
    | "invalid_json"
    | "schema_mismatch";
  httpStatus?: number;
  providerErrorCode?: string | number;
  providerErrorType?: string;
  responseStatus?: string;
  incompleteReason?: string;
  outputLength?: number;
  outputFormatHint?: "json_object" | "markdown_fence" | "non_json_text" | "unknown";
  jsonErrorPosition?: number;
  validationIssueCount?: number;
  providerRequestId?: string;
}

export class OpenRouterResearchError extends Error {
  readonly kind: "configuration" | "timeout" | "upstream" | "invalid_response";
  readonly diagnostics: OpenRouterResearchDiagnostics;

  constructor(
    message: string,
    kind: "configuration" | "timeout" | "upstream" | "invalid_response",
    diagnostics: OpenRouterResearchDiagnostics,
  ) {
    super(message);
    this.name = "OpenRouterResearchError";
    this.kind = kind;
    this.diagnostics = diagnostics;
  }
}

function extractMessage(response: OpenRouterResponse): {
  text: string;
  citations: ResearchSourceCitation[];
} {
  const message = [...(response.output ?? [])].reverse().find((item) => item.type === "message");
  const textParts = message?.content?.filter((part) => part.type === "output_text" && typeof part.text === "string") ?? [];
  const text = textParts.map((part) => part.text ?? "").join("\n");
  const citations: ResearchSourceCitation[] = [];

  for (const part of textParts) {
    for (const annotation of part.annotations ?? []) {
      if (annotation.type !== "url_citation" || typeof annotation.url !== "string") continue;
      citations.push({
        url: annotation.url,
        title: typeof annotation.title === "string" ? annotation.title : "",
        excerpt: typeof annotation.content === "string" ? annotation.content : "",
      });
    }
  }

  return { text, citations };
}

function readUsage(usage: OpenRouterUsage | undefined) {
  return {
    inputTokens: Number.isInteger(usage?.input_tokens) ? usage!.input_tokens! : 0,
    outputTokens: Number.isInteger(usage?.output_tokens) ? usage!.output_tokens! : 0,
    webSearchRequests: Number.isInteger(usage?.server_tool_use_details?.web_search_requests)
      ? usage!.server_tool_use_details!.web_search_requests!
      : 0,
  };
}

export async function runExerciseResearch(args: {
  request: ExerciseResearchRequest;
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  createId?: () => string;
}): Promise<ExerciseResearchDossier> {
  if (!args.apiKey.trim() || !args.model.trim()) {
    throw new OpenRouterResearchError(
      "OpenRouter server configuration is missing.",
      "configuration",
      { stage: "configuration" },
    );
  }

  const fetchImpl = args.fetchImpl ?? fetch;
  const now = args.now ?? (() => new Date());
  const createdAt = now().toISOString();
  const systemInstructions = [
    "Você é o Research Agent do WorkoutPlan. Pesquise o exercício solicitado e produza um dossiê técnico informativo em português brasileiro.",
    "Pesquise antes de afirmar. Priorize fontes acadêmicas, instituições de saúde/esporte, universidades, livros e publicações especializadas.",
    "Separe orientações de execução, musculatura principal/secundária/estabilizadora, articulações, biomecânica e pontos de atenção.",
    "Não invente fontes, citações, músculos, articulações, dados biomecânicos ou referências visuais. Use somente URLs efetivamente retornadas pela ferramenta de pesquisa.",
    "Cada afirmação deve listar em sourceUrls as URLs exatas que a sustentam. Se não houver suporte claro, deixe sourceUrls vazio e descreva a limitação.",
    "A confiança é uma estimativa de trabalho do agente, não uma certificação científica. Distinga fatos apoiados, sínteses e incertezas.",
    "Não ofereça diagnóstico, reabilitação, prescrição personalizada ou promessa de prevenção de lesões. Não transforme pontos de atenção em aconselhamento médico.",
    "Referências visuais são candidatas não aprovadas. sourceUrl deve ser uma URL exata de página retornada pela pesquisa; url é o endereço HTTPS do recurso e pode ser diferente. Só inclua o recurso quando a página ou o resultado pesquisado identificar esse recurso; nunca invente links.",
    "Produza uma resposta compacta e útil. Não repita no resumo o conteúdo detalhado das afirmações.",
    "Limites obrigatórios: resumo até 1.200 caracteres; até 12 afirmações; cada afirmação até 450 caracteres; cada evidência até 600 caracteres; até 3 URLs de fonte por afirmação; até 3 candidatos visuais; até 6 limitações com até 500 caracteres cada.",
    "Cubra somente os tópicos aplicáveis entre execução, musculatura, articulações, biomecânica e segurança. Prefira uma ou duas afirmações objetivas por tópico relevante, sem preencher categorias com informação especulativa.",
    "Cada afirmação deve conter uma informação verificável e uma evidência breve. Não inclua introduções, conclusões repetidas, listas extensas, explicações do processo de raciocínio ou texto fora do JSON.",
    "Se não houver fonte suficiente para uma afirmação, declare a limitação em vez de alongar ou completar por inferência.",
    "Devolva apenas o objeto JSON conforme o schema solicitado. Todo texto deve estar em pt-BR.",
  ].join("\n");

  const input = [
    systemInstructions,
    "",
    "Exercício a pesquisar:",
    JSON.stringify(args.request),
    "",
    "Inclua um resumo, afirmações individuais com evidência e fontes, candidatos visuais apenas quando a página de origem tiver sido citada e o endereço do recurso estiver identificado, e limitações encontradas.",
  ].join("\n");

  let response: Response;
  try {
    response = await fetchImpl(OPENROUTER_RESPONSES_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + args.apiKey,
        "Content-Type": "application/json",
        "X-OpenRouter-Title": "WorkoutPlan",
      },
      body: JSON.stringify({
        model: args.model,
        input,
        max_output_tokens: MAX_OUTPUT_TOKENS,
        reasoning: { effort: "low" },
        max_tool_calls: 3,
        stream: false,
        provider: { require_parameters: true },
        plugins: [{ id: "response-healing" }],
        tools: [{
          type: "openrouter:web_search",
          parameters: {
            engine: "exa",
            mode: "fast",
            max_uses: 3,
            max_results: 5,
            max_total_results: 10,
            search_context_size: "low",
            max_characters: 1800,
          },
        }],
        text: {
          format: {
            type: "json_schema",
            name: "exercise_research_dossier",
            strict: true,
            schema: outputSchema,
          },
        },
      }),
      signal: AbortSignal.timeout(100_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new OpenRouterResearchError(
        "OpenRouter request timed out.",
        "timeout",
        { stage: "network_timeout" },
      );
    }
    throw new OpenRouterResearchError(
      "OpenRouter could not be reached.",
      "upstream",
      { stage: "network_error" },
    );
  }

  let payload: OpenRouterResponse;
  try {
    payload = await response.json() as OpenRouterResponse;
  } catch {
    throw new OpenRouterResearchError(
      "OpenRouter returned an unreadable response.",
      "invalid_response",
      {
        stage: "invalid_json",
        httpStatus: response.status,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }

  if (!response.ok) {
    throw new OpenRouterResearchError(
      "OpenRouter rejected the research request.",
      "upstream",
      {
        stage: "provider_http_error",
        httpStatus: response.status,
        providerErrorCode: payload.error?.code,
        providerErrorType: payload.error?.type,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }
  if (payload.status === "incomplete") {
    const reason = payload.incomplete_details?.reason;
    if (reason === "max_output_tokens") {
      throw new OpenRouterResearchError(
        "OpenRouter truncated the research response at max_output_tokens.",
        "invalid_response",
        {
          stage: "incomplete_response",
          responseStatus: payload.status,
          incompleteReason: reason,
          outputLength: (payload.output ?? []).reduce(
            (total, item) =>
              total +
              (item.content ?? []).reduce(
                (partTotal, part) => partTotal + (part.text?.length ?? 0),
                0,
              ),
            0,
          ),
          providerRequestId:
            response.headers.get("x-request-id") ??
            response.headers.get("x-openrouter-request-id") ??
            undefined,
        },
      );
    }
    throw new OpenRouterResearchError(
      "OpenRouter returned an incomplete research response.",
      "invalid_response",
      {
        stage: "incomplete_response",
        responseStatus: payload.status,
        incompleteReason: reason,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }
  if (payload.status && payload.status !== "completed") {
    throw new OpenRouterResearchError(
      "OpenRouter did not complete the research response.",
      "invalid_response",
      {
        stage: "unexpected_response_status",
        responseStatus: payload.status,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }

  const extracted = extractMessage(payload);
  if (!extracted.text || extracted.text.length > 40_000) {
    throw new OpenRouterResearchError(
      "OpenRouter returned no usable research text.",
      "invalid_response",
      {
        stage: "empty_output",
        responseStatus: payload.status,
        outputLength: extracted.text.length,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }

  let output: ResearchAgentOutput;
  try {
    output = JSON.parse(extracted.text) as ResearchAgentOutput;
  } catch (error) {
    const normalizedText = extracted.text.trimStart();
    const outputFormatHint = normalizedText.startsWith("```")
      ? "markdown_fence"
      : normalizedText.startsWith("{")
        ? "json_object"
        : normalizedText.startsWith("[")
          ? "unknown"
          : "non_json_text";
    const jsonErrorPosition =
      error instanceof SyntaxError
        ? Number(error.message.match(/position\\s+(\\d+)/i)?.[1]) || undefined
        : undefined;

    throw new OpenRouterResearchError(
      "Research output was not valid JSON.",
      "invalid_response",
      {
        stage: "invalid_json",
        responseStatus: payload.status,
        outputLength: extracted.text.length,
        outputFormatHint,
        jsonErrorPosition,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }

  const validationIssues = validateResearchAgentOutput(output);
  if (validationIssues.length > 0) {
    throw new OpenRouterResearchError(
      "Research output did not match the required schema.",
      "invalid_response",
      {
        stage: "schema_mismatch",
        responseStatus: payload.status,
        outputLength: extracted.text.length,
        validationIssueCount: validationIssues.length,
        providerRequestId:
          response.headers.get("x-request-id") ??
          response.headers.get("x-openrouter-request-id") ??
          undefined,
      },
    );
  }

  const usage = readUsage(payload.usage);
  return createExerciseResearchDossier({
    request: args.request,
    output,
    citations: extracted.citations,
    generation: {
      model: args.model,
      promptVersion: RESEARCH_PROMPT_VERSION,
      ...usage,
    },
    id: (args.createId ?? (() => crypto.randomUUID()))(),
    createdAt,
  });
}
