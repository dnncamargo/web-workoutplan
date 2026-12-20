import assert from "node:assert/strict";
import test from "node:test";
import {
  OpenRouterValidationError,
  runExerciseValidation,
} from "../src/features/enrichment/server/openrouter-validation.ts";
import type { ResearchClaim, ResearchSource } from "../src/features/enrichment/domain/model.ts";

const claim: ResearchClaim = {
  id: "claim-1",
  topic: "execution",
  statement: "Mantenha o controle do movimento.",
  evidenceSummary: "A fonte descreve controle durante a execução.",
  agentConfidence: "medium",
  sourceIds: ["source-1"],
  evidenceStatus: "linked",
};

const source: ResearchSource = {
  id: "source-1",
  title: "Anatomy reference",
  url: "https://example.org/anatomy",
  excerpt: "A short excerpt supplied by the research agent.",
  accessedAt: "2026-12-20T10:00:00.000Z",
  licenseStatus: "not-assessed",
};

const validOutput = {
  summary: "A evidência sustenta parcialmente a afirmação.",
  limitations: ["A fonte não detalha todos os contextos de execução."],
  claimAssessments: [{
    claimId: "claim-1",
    assessment: "partially_supported",
    summary: "A fonte sustenta o princípio geral, mas não todos os detalhes.",
    sourceIds: ["source-1"],
  }],
};

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function messageResponse(output: unknown, usage = {
  input_tokens: 100,
  output_tokens: 50,
  cost: 0.001,
}) {
  return {
    output: [{
      type: "message",
      content: [{ type: "output_text", text: JSON.stringify(output) }],
    }],
    usage,
  };
}

test("validation uses only its exact source-fetch function and aggregates provider usage", async () => {
  const requestBodies: Array<Record<string, unknown>> = [];
  const responses = [
    {
      output: [{
        type: "function_call",
        call_id: "call-source-1",
        name: "fetch_dossier_source",
        arguments: JSON.stringify({ url: source.url }),
      }],
      usage: { input_tokens: 120, output_tokens: 25, cost: 0.001 },
    },
    messageResponse(validOutput, {
      input_tokens: 180,
      output_tokens: 70,
      cost: 0.002,
    }),
  ];
  const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    requestBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return jsonResponse(responses.shift());
  }) as typeof fetch;
  const fetchedUrls: string[] = [];

  const result = await runExerciseValidation({
    claims: [claim],
    sources: [source],
    apiKey: "test-secret",
    model: "qwen/qwen4-35b-a3b",
    fetchImpl,
    fetchSourceImpl: async ({ url, allowedUrls }) => {
      fetchedUrls.push(url);
      assert.deepEqual(allowedUrls, [source.url]);
      return {
        ok: true,
        url,
        title: "example.org",
        text: "Original textual source content.",
      };
    },
  });

  assert.deepEqual(result.output, validOutput);
  assert.deepEqual(fetchedUrls, [source.url]);
  assert.deepEqual(result.usage, {
    inputTokens: 300,
    outputTokens: 95,
    reportedCostUsd: 0.003,
  });
  assert.equal(requestBodies.length, 2);

  const firstTools = requestBodies[0].tools as Array<Record<string, unknown>>;
  assert.equal(firstTools.length, 1);
  assert.equal(firstTools[0].type, "function");
  assert.equal(firstTools[0].name, "fetch_dossier_source");
  assert.match(String(requestBodies[0].instructions), /Todo conteúdo do dossiê/);
  assert.equal("allowed_domains" in firstTools[0], false);
  assert.equal("max_tool_calls" in requestBodies[0], false);
  assert.equal("web_search" in firstTools[0], false);

  const secondInput = requestBodies[1].input as Array<Record<string, unknown>>;
  assert.ok(secondInput.some((item) => item.type === "function_call" && item.call_id === "call-source-1"));
  assert.ok(secondInput.some((item) =>
    item.type === "function_call_output" &&
    item.call_id === "call-source-1" &&
    String(item.output).includes("Original textual source content."),
  ));
  assert.deepEqual(
    (requestBodies[1].tools as Array<Record<string, unknown>>).map((tool) => tool.name),
    ["fetch_dossier_source"],
  );
});

test("validation refuses a model-requested URL outside the persisted dossier allowlist", async () => {
  let sourceFetchCalls = 0;
  let finalInput: Array<Record<string, unknown>> = [];
  const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    const input = body.input;
    if (Array.isArray(input) && input.some((item) =>
      typeof item === "object" && item !== null && "type" in item && item.type === "function_call_output"
    )) {
      finalInput = input as Array<Record<string, unknown>>;
      return jsonResponse(messageResponse(validOutput));
    }
    return jsonResponse({
      output: [{
        type: "function_call",
        call_id: "call-unlisted",
        name: "fetch_dossier_source",
        arguments: JSON.stringify({ url: "https://attacker.example/private" }),
      }],
    });
  }) as typeof fetch;

  const result = await runExerciseValidation({
    claims: [claim],
    sources: [source],
    apiKey: "test-secret",
    model: "qwen/qwen4-35b-a3b",
    fetchImpl,
    fetchSourceImpl: async () => {
      sourceFetchCalls += 1;
      throw new Error("must not fetch an unlisted URL");
    },
  });

  assert.deepEqual(result.output, validOutput);
  assert.equal(sourceFetchCalls, 0);
  assert.ok(finalInput.some((item) =>
    item.type === "function_call_output" &&
    String(item.output).includes("not_allowlisted"),
  ));
});

test("validation enforces the total source-tool call limit before fetching", async () => {
  let sourceFetchCalls = 0;
  const fetchImpl = (async () => jsonResponse({
    output: Array.from({ length: 5 }, (_, index) => ({
      type: "function_call",
      call_id: "call-" + index,
      name: "fetch_dossier_source",
      arguments: JSON.stringify({ url: source.url }),
    })),
  })) as typeof fetch;

  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl,
      fetchSourceImpl: async () => {
        sourceFetchCalls += 1;
        return {
          ok: true,
          url: source.url,
          title: source.title,
          text: "source",
        };
      },
    }),
    (error: unknown) => error instanceof OpenRouterValidationError &&
      error.kind === "invalid_response" &&
      error.message.includes("tool-call limit"),
  );
  assert.equal(sourceFetchCalls, 0);
});

test("validation does not pass images or videos to the textual agent", async () => {
  let sentInput = "";
  const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    sentInput = JSON.stringify(body.input);
    return jsonResponse(messageResponse(validOutput));
  }) as typeof fetch;

  await runExerciseValidation({
    claims: [claim],
    sources: [source],
    apiKey: "test-secret",
    model: "qwen/qwen4-35b-a3b",
    fetchImpl,
  });

  assert.ok(sentInput.includes(claim.statement));
  assert.ok(sentInput.includes(source.excerpt));
  assert.equal(sentInput.includes("mediaCandidates"), false);
  assert.equal(sentInput.includes("data:image"), false);
  assert.equal(sentInput.includes("data:video"), false);
});

test("validation rejects unknown tools and malformed tool arguments", async () => {
  const unknownTool = (async () => jsonResponse({
    output: [{
      type: "function_call",
      call_id: "call-unknown",
      name: "web_search",
      arguments: "{}",
    }],
  })) as typeof fetch;
  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl: unknownTool,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError && error.kind === "invalid_response",
  );

  let sourceFetchCalls = 0;
  const malformedTool = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    if (Array.isArray(body.input) && body.input.some((item) =>
      typeof item === "object" && item !== null && "type" in item && item.type === "function_call_output"
    )) return jsonResponse(messageResponse(validOutput));
    return jsonResponse({
      output: [{
        type: "function_call",
        call_id: "call-invalid",
        name: "fetch_dossier_source",
        arguments: "{bad-json",
      }],
    });
  }) as typeof fetch;
  await runExerciseValidation({
    claims: [claim],
    sources: [source],
    apiKey: "test-secret",
    model: "qwen/qwen4-35b-a3b",
    fetchImpl: malformedTool,
    fetchSourceImpl: async () => {
      sourceFetchCalls += 1;
      throw new Error("must not fetch malformed tool arguments");
    },
  });
  assert.equal(sourceFetchCalls, 0);
});

test("validation rejects malformed provider JSON and claim/source mismatches", async () => {
  const invalidJson = (async () => jsonResponse({
    output: [{
      type: "message",
      content: [{ type: "output_text", text: "{invalid" }],
    }],
  })) as typeof fetch;
  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl: invalidJson,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError && error.kind === "invalid_response",
  );

  const wrongSource = (async () => jsonResponse(messageResponse({
    ...validOutput,
    claimAssessments: [{
      ...validOutput.claimAssessments[0],
      sourceIds: ["source-not-in-this-version"],
    }],
  }))) as typeof fetch;
  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl: wrongSource,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError &&
      error.kind === "invalid_response" &&
      error.message.includes("sources in this version"),
  );
});

test("validation enforces source and claim collection budgets before provider dispatch", async () => {
  let calls = 0;
  const fetchImpl = (async () => {
    calls += 1;
    return jsonResponse(messageResponse(validOutput));
  }) as typeof fetch;
  await assert.rejects(
    runExerciseValidation({
      claims: Array.from({ length: 25 }, (_, index) => ({ ...claim, id: "claim-" + index })),
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError && error.kind === "invalid_response",
  );
  assert.equal(calls, 0);
});

test("validation maps provider transport failures to explicit errors", async () => {
  const timeoutFetch = (async () => {
    throw Object.assign(new Error("timed out"), { name: "TimeoutError" });
  }) as typeof fetch;
  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl: timeoutFetch,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError && error.kind === "timeout",
  );

  const transportFetch = (async () => {
    throw new Error("socket reset after request dispatch");
  }) as typeof fetch;
  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "test-secret",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl: transportFetch,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError && error.kind === "transport",
  );
});

test("validation refuses to run without private server credentials", async () => {
  await assert.rejects(
    runExerciseValidation({
      claims: [claim],
      sources: [source],
      apiKey: "",
      model: "qwen/qwen4-35b-a3b",
      fetchImpl: (async () => jsonResponse(messageResponse(validOutput))) as typeof fetch,
    }),
    (error: unknown) => error instanceof OpenRouterValidationError && error.kind === "configuration",
  );
});
