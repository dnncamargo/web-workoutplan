import assert from "node:assert/strict";
import test from "node:test";
import {
  OpenRouterResearchError,
  runExerciseResearch,
} from "../src/features/enrichment/server/openrouter-research.ts";

const request = {
  exerciseId: "exercise-1",
  exerciseName: "Agachamento",
};

const validOutput = {
  summary: "Resumo técnico do exercício.",
  claims: [],
  mediaCandidates: [],
  limitations: [],
};

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("research requests allow 8000 output tokens and accept a completed dossier", async () => {
  let requestBody: Record<string, unknown> | undefined;

  const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return jsonResponse({
      status: "completed",
      output: [{
        type: "message",
        content: [{
          type: "output_text",
          text: JSON.stringify(validOutput),
          annotations: [],
        }],
      }],
      usage: {
        input_tokens: 120,
        output_tokens: 80,
        server_tool_use_details: { web_search_requests: 1 },
      },
    });
  }) as typeof fetch;

  const dossier = await runExerciseResearch({
    request,
    apiKey: "test-secret",
    model: "deepseek/deepseek-v4.1-flash-1214",
    fetchImpl,
    now: () => new Date("2026-12-21T12:00:00.000Z"),
    createId: () => "research-test-id",
  });

  assert.equal(requestBody?.max_output_tokens, 8_000);
  assert.deepEqual(requestBody?.reasoning, { effort: "low" });
  assert.equal(requestBody?.model, "deepseek/deepseek-v4.1-flash-1214");
  const text = requestBody?.text as { format?: { schema?: Record<string, unknown> } };
  const schema = text.format?.schema as {
    properties?: Record<string, { maxLength?: number; maxItems?: number; items?: { maxLength?: number } }>;
  };
  assert.equal(schema.properties?.summary?.maxLength, 1_200);
  assert.equal(schema.properties?.claims?.maxItems, 12);
  assert.equal(schema.properties?.mediaCandidates?.maxItems, 3);
  assert.equal(schema.properties?.limitations?.maxItems, 6);
  assert.equal(dossier.id, "research-test-id");
  assert.equal(dossier.summary, validOutput.summary);
  assert.equal(dossier.generation.promptVersion, "exercise-research-v2");
  assert.equal(dossier.generation.outputTokens, 80);
  assert.equal(dossier.generation.webSearchRequests, 1);
});

test("research rejects a response truncated by the output-token limit", async () => {
  const fetchImpl = (async () => jsonResponse({
    status: "incomplete",
    incomplete_details: { reason: "max_output_tokens" },
    output: [],
    usage: {
      input_tokens: 300,
      output_tokens: 8_000,
    },
  })) as typeof fetch;

  await assert.rejects(
    runExerciseResearch({
      request,
      apiKey: "test-secret",
      model: "deepseek/deepseek-v4.1-flash-1214",
      fetchImpl,
    }),
    (error: unknown) =>
      error instanceof OpenRouterResearchError &&
      error.kind === "invalid_response" &&
      error.message.includes("max_output_tokens"),
  );
});

test("research rejects incomplete responses with an unexpected incomplete reason", async () => {
  const fetchImpl = (async () => jsonResponse({
    status: "incomplete",
    incomplete_details: { reason: "other" },
    output: [],
  })) as typeof fetch;

  await assert.rejects(
    runExerciseResearch({
      request,
      apiKey: "test-secret",
      model: "deepseek/deepseek-v4.1-flash-1214",
      fetchImpl,
    }),
    (error: unknown) =>
      error instanceof OpenRouterResearchError &&
      error.kind === "invalid_response" &&
      error.message.includes("incomplete"),
  );
});


test("research rejects output exceeding the compact claim and text limits", async () => {
  const tooManyClaims = {
    ...validOutput,
    claims: Array.from({ length: 13 }, () => ({
      topic: "execution",
      statement: "Execução controlada.",
      evidenceSummary: "Evidência breve.",
      confidence: "medium",
      sourceUrls: [],
    })),
  };

  const fetchImpl = (async () => jsonResponse({
    status: "completed",
    output: [{
      type: "message",
      content: [{
        type: "output_text",
        text: JSON.stringify(tooManyClaims),
        annotations: [],
      }],
    }],
  })) as typeof fetch;

  await assert.rejects(
    runExerciseResearch({
      request,
      apiKey: "test-secret",
      model: "deepseek/deepseek-v4.1-flash-1214",
      fetchImpl,
    }),
    (error: unknown) =>
      error instanceof OpenRouterResearchError &&
      error.kind === "invalid_response" &&
      error.message.includes("schema"),
  );
});

test("research sends concise-output instructions and uses prompt version 2", async () => {
  let requestBody: Record<string, unknown> | undefined;
  const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return jsonResponse({
      status: "completed",
      output: [{
        type: "message",
        content: [{
          type: "output_text",
          text: JSON.stringify(validOutput),
          annotations: [],
        }],
      }],
    });
  }) as typeof fetch;

  const dossier = await runExerciseResearch({
    request,
    apiKey: "test-secret",
    model: "deepseek/deepseek-v4.1-flash-1214",
    fetchImpl,
    createId: () => "research-v2",
  });

  assert.match(String(requestBody?.input), /até 12 afirmações/);
  assert.match(String(requestBody?.input), /Não inclua .*processo de raciocínio/);
  assert.equal(dossier.generation.promptVersion, "exercise-research-v2");
});
