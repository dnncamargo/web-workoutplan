import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";
import {
  applyReviewDecision,
  reviewItemKey,
  type EnrichmentReviewProjection,
  type ResearchClaim,
  type ResearchMediaCandidate,
  type ResearchSource,
  type ReviewDecisionAction,
  type ReviewFlagCategory,
  type ReviewItemType,
} from "../domain/model.ts";
import { selectAutomatedValidation, type AutomatedValidationView, type PersistedValidationRecord, type ValidationRunRecord } from "../domain/validation-read-model.ts";

type DocumentData = Record<string, unknown>;

export interface PersistedResearchVersion {
  versionId: string;
  versionNumber: number;
  exerciseId: string;
  exerciseNameAtGeneration: string;
  summary: string;
  limitations: string[];
  locale: "pt-BR";
  contentHash: string;
  generation: DocumentData;
  createdAt: unknown;
}

export interface ExerciseEnrichmentView {
  latestVersionId: string | null;
  latestVersionNumber: number;
  activeRequestId: string | null;
  reviewProjection: EnrichmentReviewProjection | null;
  version: PersistedResearchVersion | null;
  claims: ResearchClaim[];
  sources: ResearchSource[];
  mediaCandidates: ResearchMediaCandidate[];
  automatedValidation: AutomatedValidationView;
}

export interface RecordReviewDecisionInput {
  ownerUid: string;
  exerciseId: string;
  versionId: string;
  itemType: ReviewItemType;
  itemId: string;
  action: ReviewDecisionAction;
  flagCategory?: ReviewFlagCategory;
  note?: string;
}

function assertPathSegment(value: string, label: string): void {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new TypeError(label + " is invalid.");
  }
}

function asRecord(value: unknown, label: string): DocumentData {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(label + " is malformed.");
  }
  return value as DocumentData;
}

function readProjection(value: unknown): EnrichmentReviewProjection | null {
  if (value === null || value === undefined) return null;
  const data = asRecord(value, "Review projection");
  const itemStatesValue = data.itemStates ?? {};
  const itemStates = asRecord(itemStatesValue, "Review item states");
  return {
    versionId: String(data.versionId ?? ""),
    state: data.state as EnrichmentReviewProjection["state"],
    itemCount: Number(data.itemCount),
    pendingCount: Number(data.pendingCount),
    approvedCount: Number(data.approvedCount),
    rejectedCount: Number(data.rejectedCount),
    flaggedCount: Number(data.flaggedCount),
    itemStates: itemStates as EnrichmentReviewProjection["itemStates"],
    computedAt: data.computedAt,
  };
}

function sortById<T extends { id: string }>(items: T[]): T[] {
  return items.sort((left, right) => left.id.localeCompare(right.id, "pt-BR"));
}

/**
 * Reads the latest persisted enrichment using the Firebase client SDK.
 * Firestore Security Rules restrict this private path to the configured owner.
 */
export async function getExerciseEnrichment(
  db: Firestore,
  ownerUid: string,
  exerciseId: string,
): Promise<ExerciseEnrichmentView | null> {
  assertPathSegment(ownerUid, "ownerUid");
  assertPathSegment(exerciseId, "exerciseId");

  const rootPath = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const rootSnapshot = await getDoc(doc(db, rootPath));
  if (!rootSnapshot.exists()) return null;

  const root = rootSnapshot.data();
  const latestVersionId = typeof root.latestVersionId === "string" ? root.latestVersionId : null;
  const latestVersionNumber = Number.isInteger(root.latestVersionNumber) ? root.latestVersionNumber as number : 0;
  const activeRequestId = typeof root.activeRequestId === "string" ? root.activeRequestId : null;
  const reviewProjection = readProjection(root.reviewProjection);

  if (!latestVersionId) {
    return {
      latestVersionId: null,
      latestVersionNumber,
      activeRequestId,
      reviewProjection,
      version: null,
      claims: [],
      sources: [],
      mediaCandidates: [],
      automatedValidation: { state: "not_requested", runId: null, validation: null },
    };
  }
  assertPathSegment(latestVersionId, "latestVersionId");

  const versionPath = rootPath + "/versions/" + latestVersionId;
  const [versionSnapshot, claimSnapshot, sourceSnapshot, mediaSnapshot, runSnapshot, validationSnapshot] = await Promise.all([
    getDoc(doc(db, versionPath)),
    getDocs(collection(db, versionPath + "/claims")),
    getDocs(collection(db, versionPath + "/sources")),
    getDocs(collection(db, versionPath + "/mediaCandidates")),
    getDocs(collection(db, versionPath + "/validationRuns")),
    getDocs(collection(db, versionPath + "/validations")),
  ]);
  if (!versionSnapshot.exists()) {
    throw new Error("A versão mais recente do enriquecimento não está disponível.");
  }

  const versionData = versionSnapshot.data();
  const version: PersistedResearchVersion = {
    versionId: latestVersionId,
    versionNumber: Number(versionData.versionNumber),
    exerciseId,
    exerciseNameAtGeneration: String(versionData.exerciseNameAtGeneration ?? ""),
    summary: String(versionData.summary ?? ""),
    limitations: Array.isArray(versionData.limitations)
      ? versionData.limitations.filter((item): item is string => typeof item === "string")
      : [],
    locale: "pt-BR",
    contentHash: String(versionData.contentHash ?? ""),
    generation: asRecord(versionData.generation, "Version generation metadata"),
    createdAt: versionData.createdAt,
  };

  const claims = sortById(claimSnapshot.docs.map((snapshot) => {
    const data = snapshot.data() as ResearchClaim;
    if (data.id !== snapshot.id) throw new Error("A identidade de uma afirmação não corresponde ao documento.");
    return data;
  }));
  const sources = sortById(sourceSnapshot.docs.map((snapshot) => {
    const data = snapshot.data() as ResearchSource;
    if (data.id !== snapshot.id) throw new Error("A identidade de uma fonte não corresponde ao documento.");
    return data;
  }));
  const mediaCandidates = sortById(mediaSnapshot.docs.map((snapshot) => {
    const data = snapshot.data() as ResearchMediaCandidate;
    if (data.id !== snapshot.id) throw new Error("A identidade de uma mídia não corresponde ao documento.");
    return data;
  }));
  const validationRuns = runSnapshot.docs.map((snapshot) => {
    const data = snapshot.data();
    return {
      id: snapshot.id,
      versionId: String(data.versionId ?? ""),
      contentHash: String(data.contentHash ?? ""),
      status: data.status as ValidationRunRecord["status"],
      createdAt: data.createdAt,
    };
  });
  const validations = validationSnapshot.docs.map((snapshot) => ({
    ...snapshot.data(),
    id: snapshot.id,
  }) as unknown as PersistedValidationRecord);
  const automatedValidation = selectAutomatedValidation(
    validationRuns,
    validations,
    latestVersionId,
    version.contentHash,
    claims,
    sources,
  );

  if (reviewProjection && reviewProjection.versionId !== latestVersionId) {
    throw new Error("O estado de revisão não corresponde à versão mais recente.");
  }

  return {
    latestVersionId,
    latestVersionNumber,
    activeRequestId,
    reviewProjection,
    version,
    claims,
    sources,
    mediaCandidates,
    automatedValidation,
  };
}

/**
 * Appends a human decision and updates its compact read projection atomically.
 * A transaction on the root document serializes decisions and assigns sequence.
 */
export async function recordExerciseEnrichmentDecision(
  db: Firestore,
  input: RecordReviewDecisionInput,
): Promise<EnrichmentReviewProjection> {
  const {
    ownerUid,
    exerciseId,
    versionId,
    itemType,
    itemId,
    action,
    flagCategory,
    note,
  } = input;
  assertPathSegment(ownerUid, "ownerUid");
  assertPathSegment(exerciseId, "exerciseId");
  assertPathSegment(versionId, "versionId");
  assertPathSegment(itemId, "itemId");

  if (action === "flag") {
    const allowed: readonly ReviewFlagCategory[] = [
      "incorrect_information",
      "anatomy_biomechanics",
      "unsuitable_source",
      "translation",
      "media",
      "other",
    ];
    if (!flagCategory || !allowed.includes(flagCategory)) {
      throw new TypeError("Selecione uma categoria para sinalizar o item.");
    }
  } else if (flagCategory !== undefined) {
    throw new TypeError("Categoria de sinalização só pode ser enviada ao sinalizar um item.");
  }

  const normalizedNote = note?.trim();
  if (normalizedNote && normalizedNote.length > 1000) {
    throw new TypeError("A observação deve ter no máximo 1.000 caracteres.");
  }

  const rootPath = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const rootRef = doc(db, rootPath);
  const versionRef = doc(db, rootPath + "/versions/" + versionId);
  const childCollection = itemType === "claim" ? "claims" : "mediaCandidates";
  const itemRef = doc(db, rootPath + "/versions/" + versionId + "/" + childCollection + "/" + itemId);
  const decisionRef = doc(collection(db, rootPath + "/decisions"));
  const itemKey = reviewItemKey(itemType, itemId);

  return runTransaction(db, async (transaction) => {
    const [rootSnapshot, versionSnapshot, itemSnapshot] = await Promise.all([
      transaction.get(rootRef),
      transaction.get(versionRef),
      transaction.get(itemRef),
    ]);
    if (!rootSnapshot.exists() || !versionSnapshot.exists() || !itemSnapshot.exists()) {
      throw new Error("O item de enriquecimento não está mais disponível.");
    }

    const root = rootSnapshot.data();
    if (root.latestVersionId !== versionId) {
      throw new Error("Esta versão deixou de ser a mais recente. Atualize a revisão.");
    }
    const projection = readProjection(root.reviewProjection);
    if (!projection || projection.versionId !== versionId) {
      throw new Error("A projeção de revisão não está disponível.");
    }

    const sequence = Number(root.lastDecisionSequence) + 1;
    if (!Number.isSafeInteger(sequence) || sequence <= 0) {
      throw new Error("A sequência de decisões está inválida.");
    }
    const nextProjection = applyReviewDecision(
      projection,
      itemKey,
      action,
      new Date().toISOString(),
    );

    const decision: DocumentData = {
      sequence,
      versionId,
      itemType,
      itemId,
      action,
      actorUid: ownerUid,
      createdAt: serverTimestamp(),
    };
    if (action === "flag" && flagCategory) decision.flagCategory = flagCategory;
    if (normalizedNote) decision.note = normalizedNote;

    transaction.set(decisionRef, decision);
    transaction.update(rootRef, {
      lastDecisionSequence: sequence,
      lastDecisionId: decisionRef.id,
      updatedAt: serverTimestamp(),
      reviewProjection: {
        ...nextProjection,
        computedAt: serverTimestamp(),
      },
    });
    return nextProjection;
  });
}
