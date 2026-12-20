import {
  decodeDocument,
  writeDocument,
  type FirestoreDocument,
} from "./firestore-rest.ts";
import type { FirestoreDataStore } from "./firestore-store.ts";

type DocumentData = Record<string, unknown>;
const DAY_LIMIT = 3;
const MONTH_LIMIT = 30;

export interface StartExerciseResearchInput {
  uid: string;
  exerciseId: string;
  requestId: string;
  now: Date;
}

export type StartExerciseResearchResult =
  | {
      kind: "started";
      request: DocumentData;
      root: DocumentData;
      dayUsage: DocumentData;
      monthUsage: DocumentData;
    }
  | { kind: "already_running"; request: DocumentData }
  | { kind: "terminal"; request: DocumentData }
  | { kind: "not_found" }
  | { kind: "invalid_state"; status: string }
  | { kind: "lock_lost" }
  | { kind: "reservation_expired" }
  | { kind: "quota_exceeded"; period: "day" | "month" }
  | { kind: "usage_corrupt"; period: "day" | "month" };

function decodeOptional(doc: FirestoreDocument | null): DocumentData {
  return doc ? decodeDocument(doc) : {};
}

function isExpired(leaseExpiresAt: unknown, nowMs: number): boolean {
  if (typeof leaseExpiresAt !== "string") return true;
  const expiresAt = Date.parse(leaseExpiresAt);
  return !Number.isFinite(expiresAt) || expiresAt <= nowMs;
}

function getStartedCount(doc: FirestoreDocument | null): number | null {
  if (!doc) return 0;
  const value = decodeDocument(doc).startedCount;
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : null;
}

function getCivilPeriods(now: Date): { day: string; month: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const day = values.year + "-" + values.month + "-" + values.day;
  return { day, month: day.slice(0, 7) };
}

/**
 * Atomically transitions a reserved request to running and consumes both
 * quota counters. No provider/network work may happen inside this transaction.
 */
export async function startExerciseResearch(
  db: Pick<FirestoreDataStore, "transaction">,
  input: StartExerciseResearchInput,
): Promise<StartExerciseResearchResult> {
  const { uid, exerciseId, requestId, now } = input;
  if (!Number.isFinite(now.getTime())) {
    throw new TypeError("Research start time must be a valid Date.");
  }

  const rootPath = "users/" + uid + "/exerciseEnrichments/" + exerciseId;
  const requestPath = rootPath + "/requests/" + requestId;
  const nowMs = now.getTime();
  const leaseExpiresAt = new Date(nowMs + 180_000);
  const { day, month } = getCivilPeriods(now);
  const dayPath = "users/" + uid + "/exerciseEnrichmentUsage/day-" + day;
  const monthPath = "users/" + uid + "/exerciseEnrichmentUsage/month-" + month;

  return db.transaction(async (tx) => {
    const [requestDoc, rootDoc] = await Promise.all([
      tx.get(requestPath),
      tx.get(rootPath),
    ]);

    if (!requestDoc) return { kind: "not_found" };

    const request = decodeDocument(requestDoc);
    const status = String(request.status ?? "");

    if (status === "running") {
      return { kind: "already_running", request };
    }
    if (["succeeded", "failed", "indeterminate"].includes(status)) {
      return { kind: "terminal", request };
    }
    if (status !== "reserved") {
      return { kind: "invalid_state", status };
    }

    const root = decodeOptional(rootDoc);
    if (
      root.activeRequestId !== requestId ||
      root.activeRequestLeaseExpiresAt !== request.leaseExpiresAt
    ) {
      return { kind: "lock_lost" };
    }

    if (isExpired(request.leaseExpiresAt, nowMs)) {
      tx.addWrite(writeDocument(requestPath, {
        ...request,
        status: "failed",
        failure: { code: "reservation_expired" },
        leaseExpiresAt: null,
        finishedAt: now,
        updatedAt: now,
      }));
      tx.addWrite(writeDocument(rootPath, {
        ...root,
        activeRequestId: null,
        activeRequestLeaseExpiresAt: null,
        updatedAt: now,
      }));
      return { kind: "reservation_expired" };
    }

    const [dayDoc, monthDoc] = await Promise.all([
      tx.get(dayPath),
      tx.get(monthPath),
    ]);
    const dayCount = getStartedCount(dayDoc);
    const monthCount = getStartedCount(monthDoc);

    if (dayCount === null) return { kind: "usage_corrupt", period: "day" };
    if (monthCount === null) return { kind: "usage_corrupt", period: "month" };

    if (dayCount >= DAY_LIMIT) {
      tx.addWrite(writeDocument(requestPath, {
        ...request,
        status: "failed",
        failure: { code: "quota_exceeded", period: "day" },
        leaseExpiresAt: null,
        finishedAt: now,
        updatedAt: now,
      }));
      tx.addWrite(writeDocument(rootPath, {
        ...root,
        activeRequestId: null,
        activeRequestLeaseExpiresAt: null,
        updatedAt: now,
      }));
      return { kind: "quota_exceeded", period: "day" };
    }

    if (monthCount >= MONTH_LIMIT) {
      tx.addWrite(writeDocument(requestPath, {
        ...request,
        status: "failed",
        failure: { code: "quota_exceeded", period: "month" },
        leaseExpiresAt: null,
        finishedAt: now,
        updatedAt: now,
      }));
      tx.addWrite(writeDocument(rootPath, {
        ...root,
        activeRequestId: null,
        activeRequestLeaseExpiresAt: null,
        updatedAt: now,
      }));
      return { kind: "quota_exceeded", period: "month" };
    }

    const runningRequest: DocumentData = {
      ...request,
      status: "running",
      startedAt: now,
      updatedAt: now,
      leaseExpiresAt,
      usageDayId: dayPath.split("/").at(-1),
      usageMonthId: monthPath.split("/").at(-1),
    };
    const runningRoot: DocumentData = {
      ...root,
      activeRequestId: requestId,
      activeRequestLeaseExpiresAt: leaseExpiresAt,
      updatedAt: now,
    };
    const nextDayUsage: DocumentData = {
      ...decodeOptional(dayDoc),
      periodType: "day",
      periodKey: day,
      startedCount: dayCount + 1,
      updatedAt: now,
      lastRequestId: requestId,
      lastExerciseId: exerciseId,
      lastStartedAt: now,
    };
    const nextMonthUsage: DocumentData = {
      ...decodeOptional(monthDoc),
      periodType: "month",
      periodKey: month,
      startedCount: monthCount + 1,
      updatedAt: now,
      lastRequestId: requestId,
      lastExerciseId: exerciseId,
      lastStartedAt: now,
    };

    tx.addWrite(writeDocument(requestPath, runningRequest));
    tx.addWrite(writeDocument(rootPath, runningRoot));
    tx.addWrite({
      ...writeDocument(dayPath, nextDayUsage),
      ...(!dayDoc ? { currentDocument: { exists: false } } : {}),
    });
    tx.addWrite({
      ...writeDocument(monthPath, nextMonthUsage),
      ...(!monthDoc ? { currentDocument: { exists: false } } : {}),
    });

    return {
      kind: "started",
      request: runningRequest,
      root: runningRoot,
      dayUsage: nextDayUsage,
      monthUsage: nextMonthUsage,
    };
  });
}
