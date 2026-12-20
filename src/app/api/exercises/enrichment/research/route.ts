import { createHash } from "node:crypto";
import { authenticateOwnerRequest } from "@/features/auth/server/server-auth";
import { FirestoreRest, decodeDocument, writeDocument, versionWrites } from "@/features/enrichment/server/firestore-rest";
import { validateExerciseResearchRequest } from "@/features/enrichment/domain/model";
import { runExerciseResearch, OpenRouterResearchError } from "@/features/enrichment/server/openrouter-research";

export const runtime = "nodejs";
const LIMIT = 16 * 1024;
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

async function readBounded(request: Request): Promise<unknown> {
  if (!request.body) throw Object.assign(new Error("empty"), { status: 400 });
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > LIMIT) { await reader.cancel(); throw Object.assign(new Error("large"), { status: 413 }); } chunks.push(value); }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))); }
  catch { throw Object.assign(new Error("invalid"), { status: 400 }); }
}

function service(uid: string, token: string): FirestoreRest {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  if (!projectId) throw new Error("configuration");
  return new FirestoreRest(projectId, token);
}
function bearer(request: Request): string | null { return /^Bearer\s+([^\s]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null; }
function validUuid(value: string | null): boolean { return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)); }

export async function GET(request: Request): Promise<Response> {
  const auth = await authenticateOwnerRequest(request); if (!auth.ok) return json({ error: "unauthorized" }, auth.status);
  const { searchParams } = new URL(request.url); const exerciseId = searchParams.get("exerciseId"); const requestId = searchParams.get("requestId");
  if (!exerciseId || !requestId) return json({ error: "invalid_query" }, 400);
  try { const db = service(auth.uid, bearer(request)!); const doc = await db.get(`users/${auth.uid}/exerciseEnrichments/${exerciseId}/requests/${requestId}`); return doc ? json(decodeDocument(doc)) : json({ error: "not_found" }, 404); }
  catch { return json({ error: "firestore_unavailable" }, 503); }
}

export async function POST(request: Request): Promise<Response> {
  const token = bearer(request); const auth = await authenticateOwnerRequest(request); if (!auth.ok) return json({ error: "unauthorized" }, auth.status);
  const key = request.headers.get("idempotency-key"); if (!validUuid(key)) return json({ error: "invalid_idempotency_key" }, 400);
  let body: unknown; try { body = await readBounded(request); } catch (e) { return json({ error: "invalid_body" }, (e as { status?: number }).status ?? 400); }
  if (validateExerciseResearchRequest(body).length) return json({ error: "invalid_body" }, 400);
  const { exerciseId } = body as { exerciseId: string }; const rootPath = `users/${auth.uid}/exerciseEnrichments/${exerciseId}`;
  const requestId = hash([auth.uid, exerciseId, "research", key]); const reqPath = `${rootPath}/requests/${requestId}`;
  try {
    const db = service(auth.uid, token!); const exerciseDoc = await db.get(`users/${auth.uid}/exercises/${exerciseId}`);
    if (!exerciseDoc) return json({ error: "not_found" }, 404);
    const exercise = decodeDocument(exerciseDoc); if (exercise.id !== exerciseId || typeof exercise.name !== "string") return json({ error: "exercise_unavailable" }, 404);
    const canonical = { id: exercise.id, name: exercise.name, relationship: exercise.relationship, execution: exercise.execution, ...(exercise.anatomy ? { anatomy: exercise.anatomy } : {}), ...(exercise.biomechanics ? { biomechanics: exercise.biomechanics } : {}) };
    const exerciseSnapshotHash = hash(canonical); const fingerprint = hash({ exerciseId }); const now = new Date(); const nowIso = now.toISOString();
    const existing = await db.get(reqPath);
    if (existing) { const data = decodeDocument(existing); if (data.requestFingerprint !== fingerprint) return json({ error: "idempotency_conflict" }, 409); if (data.status === "succeeded") return json(data); if (["failed", "indeterminate"].includes(String(data.status))) return json(data, data.status === "indeterminate" ? 504 : 200); return json({ requestId, status: data.status }, 202); }
    const activeRoot = await db.get(rootPath); const root = activeRoot ? decodeDocument(activeRoot) : {};
    if (root.activeRequestId) return json({ error: "research_in_progress", requestId: root.activeRequestId }, 409);
    const dateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
    const day = dateFmt.format(now); const month = day.slice(0, 7); const dayPath = `users/${auth.uid}/exerciseEnrichmentUsage/day-${day}`; const monthPath = `users/${auth.uid}/exerciseEnrichmentUsage/month-${month}`;
    const reservation = { schemaVersion: 1, operation: "research", exerciseId, status: "reserved", idempotencyKeyHash: hash(key), requestFingerprint: fingerprint, exerciseSnapshotHash, createdAt: nowIso, updatedAt: nowIso, reservedAt: nowIso, startedAt: null, finishedAt: null, leaseExpiresAt: new Date(now.getTime() + 30_000).toISOString(), model: process.env.OPENROUTER_MODEL?.trim() || "deepseek/deepseek-v4.1-flash-1214", promptVersion: "exercise-research-v1", resultVersionId: null, usage: null, failure: null };
    await db.commit([writeDocument(rootPath, { schemaVersion: 1, exerciseId, latestVersionId: root.latestVersionId ?? null, latestVersionNumber: root.latestVersionNumber ?? 0, activeRequestId: requestId, activeRequestLeaseExpiresAt: reservation.leaseExpiresAt, lastDecisionSequence: root.lastDecisionSequence ?? 0, reviewProjection: root.reviewProjection ?? null, createdAt: root.createdAt ?? nowIso, updatedAt: nowIso }), writeDocument(reqPath, reservation), writeDocument(dayPath, { periodType: "day", periodKey: day, startedCount: 0, updatedAt: nowIso }), writeDocument(monthPath, { periodType: "month", periodKey: month, startedCount: 0, updatedAt: nowIso })]);
    const dayDoc = await db.get(dayPath); const monthDoc = await db.get(monthPath); const dayCount = Number(decodeDocument(dayDoc!).startedCount ?? 0); const monthCount = Number(decodeDocument(monthDoc!).startedCount ?? 0);
    if (dayCount >= 3 || monthCount >= 30) { await db.commit([writeDocument(reqPath, { ...reservation, status: "failed", failure: { code: "quota_exceeded" }, finishedAt: nowIso, updatedAt: nowIso }), writeDocument(rootPath, { ...root, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: nowIso })]); return json({ error: "quota_exceeded" }, 429); }
    await db.commit([writeDocument(reqPath, { ...reservation, status: "running", startedAt: nowIso, updatedAt: nowIso, leaseExpiresAt: new Date(now.getTime() + 180_000).toISOString() }), writeDocument(rootPath, { ...root, activeRequestId: requestId, activeRequestLeaseExpiresAt: new Date(now.getTime() + 180_000).toISOString(), updatedAt: nowIso }), writeDocument(dayPath, { periodType: "day", periodKey: day, startedCount: dayCount + 1, updatedAt: nowIso }), writeDocument(monthPath, { periodType: "month", periodKey: month, startedCount: monthCount + 1, updatedAt: nowIso })]);
    let dossier;
    try { dossier = await runExerciseResearch({ request: { exerciseId, exerciseName: exercise.name }, apiKey: process.env.OPENROUTER_API_KEY ?? "", model: reservation.model as string }); }
    catch (e) { const indeterminate = e instanceof OpenRouterResearchError && ["timeout", "upstream"].includes(e.kind); await db.commit([writeDocument(reqPath, { ...reservation, status: indeterminate ? "indeterminate" : "failed", startedAt: nowIso, finishedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), failure: { code: indeterminate ? "provider_indeterminate" : "provider_failed" } }), writeDocument(rootPath, { ...root, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: new Date().toISOString() })]); return json({ requestId, status: indeterminate ? "indeterminate" : "failed" }, indeterminate ? 504 : 502); }
    const latestExerciseDoc = await db.get(`users/${auth.uid}/exercises/${exerciseId}`); if (!latestExerciseDoc || hash(decodeDocument(latestExerciseDoc)) !== exerciseSnapshotHash) { await db.commit([writeDocument(reqPath, { ...reservation, status: "failed", failure: { code: latestExerciseDoc ? "exercise_changed_during_research" : "exercise_unavailable" }, finishedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }), writeDocument(rootPath, { ...root, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: new Date().toISOString() })]); return json({ requestId, status: "failed" }, 502); }
    const versionId = hash([requestId, dossier.id]); const versionNumber = Number(root.latestVersionNumber ?? 0) + 1; const finished = new Date().toISOString();
    const writes = versionWrites(rootPath, dossier, versionId, versionNumber, exerciseSnapshotHash, requestId, finished);
    writes.push(writeDocument(reqPath, { ...reservation, status: "succeeded", startedAt: nowIso, finishedAt: finished, updatedAt: finished, resultVersionId: versionId, usage: dossier.generation }));
    writes.push(writeDocument(rootPath, { ...root, latestVersionId: versionId, latestVersionNumber: versionNumber, activeRequestId: null, activeRequestLeaseExpiresAt: null, updatedAt: finished, reviewProjection: { versionId, state: "not_started", itemCount: dossier.claims.length + dossier.mediaCandidates.length, pendingCount: dossier.claims.length + dossier.mediaCandidates.length, approvedCount: 0, rejectedCount: 0, flaggedCount: 0, computedAt: finished } }));
    await db.commit(writes); return json({ requestId, status: "succeeded", resultVersionId: versionId }, 201);
  } catch (e) { return json({ error: e instanceof Error && e.message === "configuration" ? "server_not_configured" : "persistence_failed" }, e instanceof Error && e.message === "configuration" ? 503 : 502); }
}
