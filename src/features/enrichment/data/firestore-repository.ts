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
import { buildHumanEditVersion, type HumanEditSourceInput } from "../domain/human-edit-model.ts";
import { deriveHistoricalItemStates, type HistoricalDecision } from "../domain/history-model.ts";

type DocumentData = Record<string, unknown>;

export interface PersistedResearchVersion {
  versionId: string;
  versionNumber: number;
  origin: "research" | "human-edit";
  parentVersionId: string | null;
  createdByUid: string | null;
  editedClaimId: string | null;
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
  decisions?: HistoricalDecision[];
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

export interface CreateHumanEditVersionInput {
  ownerUid: string;
  exerciseId: string;
  expectedVersionId: string;
  claimId: string;
  statement: string;
  evidenceSummary: string;
}

export interface CreateHumanEditVersionResult {
  versionId: string;
  versionNumber: number;
}

export interface EnrichmentVersionHistory {
  currentVersionId: string | null;
  currentVersionNumber: number;
  versions: PersistedResearchVersion[];
}

export interface EnrichmentVersionDetails extends ExerciseEnrichmentView {
  decisions: HistoricalDecision[];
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
    origin: versionData.origin === "human-edit" ? "human-edit" : "research",
    parentVersionId: typeof versionData.parentVersionId === "string" ? versionData.parentVersionId : null,
    createdByUid: typeof versionData.createdByUid === "string" ? versionData.createdByUid : null,
    editedClaimId: typeof versionData.editedClaimId === "string" ? versionData.editedClaimId : null,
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

function readPersistedVersion(data: DocumentData, snapshotId: string, exerciseId: string): PersistedResearchVersion {
  if (data.versionId !== undefined && data.versionId !== snapshotId) throw new Error("A identidade da versão não corresponde ao documento.");
  if (data.exerciseId !== undefined && data.exerciseId !== exerciseId) throw new Error("A versão não pertence ao exercício consultado.");
  const versionNumber = Number(data.versionNumber);
  if (!Number.isSafeInteger(versionNumber) || versionNumber < 1) throw new Error("O número da versão é inválido.");
  return {
    versionId: snapshotId, versionNumber,
    origin: data.origin === "human-edit" ? "human-edit" : "research",
    parentVersionId: typeof data.parentVersionId === "string" ? data.parentVersionId : null,
    createdByUid: typeof data.createdByUid === "string" ? data.createdByUid : null,
    editedClaimId: typeof data.editedClaimId === "string" ? data.editedClaimId : null,
    exerciseId, exerciseNameAtGeneration: String(data.exerciseNameAtGeneration ?? ""),
    summary: String(data.summary ?? ""),
    limitations: Array.isArray(data.limitations) ? data.limitations.filter((item): item is string => typeof item === "string") : [],
    locale: "pt-BR", contentHash: String(data.contentHash ?? ""),
    generation: asRecord(data.generation, "Version generation metadata"), createdAt: data.createdAt,
  };
}

export async function getExerciseEnrichmentVersions(db: Firestore, ownerUid: string, exerciseId: string): Promise<EnrichmentVersionHistory | null> {
  assertPathSegment(ownerUid, "ownerUid"); assertPathSegment(exerciseId, "exerciseId");
  const rootPath = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const rootSnapshot = await getDoc(doc(db, rootPath));
  if (!rootSnapshot.exists()) return null;
  const root = rootSnapshot.data();
  const currentVersionId = typeof root.latestVersionId === "string" ? root.latestVersionId : null;
  const currentVersionNumber = Number.isInteger(root.latestVersionNumber) ? Number(root.latestVersionNumber) : 0;
  const snapshots = await getDocs(collection(db, rootPath + "/versions"));
  const versions = snapshots.docs.map((snapshot) => readPersistedVersion(snapshot.data(), snapshot.id, exerciseId))
    .sort((left, right) => right.versionNumber - left.versionNumber || right.versionId.localeCompare(left.versionId));
  if (currentVersionId) {
    const current = versions.find((version) => version.versionId === currentVersionId);
    if (!current || current.versionNumber !== currentVersionNumber) throw new Error("O ponteiro da versão mais recente é inconsistente.");
  }
  return { currentVersionId, currentVersionNumber, versions };
}

export async function getExerciseEnrichmentVersion(db: Firestore, ownerUid: string, exerciseId: string, versionId: string): Promise<EnrichmentVersionDetails> {
  assertPathSegment(ownerUid, "ownerUid"); assertPathSegment(exerciseId, "exerciseId"); assertPathSegment(versionId, "versionId");
  const rootPath = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const rootSnapshot = await getDoc(doc(db, rootPath));
  if (!rootSnapshot.exists()) throw new Error("O enriquecimento não está disponível.");
  const root = rootSnapshot.data();
  const versionPath = rootPath + "/versions/" + versionId;
  const [versionSnapshot, claimSnapshot, sourceSnapshot, mediaSnapshot, runSnapshot, validationSnapshot, decisionSnapshot] = await Promise.all([
    getDoc(doc(db, versionPath)), getDocs(collection(db, versionPath + "/claims")), getDocs(collection(db, versionPath + "/sources")),
    getDocs(collection(db, versionPath + "/mediaCandidates")), getDocs(collection(db, versionPath + "/validationRuns")),
    getDocs(collection(db, versionPath + "/validations")), getDocs(collection(db, rootPath + "/decisions")),
  ]);
  if (!versionSnapshot.exists()) throw new Error("A versão histórica selecionada não está disponível.");
  const version = readPersistedVersion(versionSnapshot.data(), versionId, exerciseId);
  const claims = sortById(claimSnapshot.docs.map((snapshot) => { const data = snapshot.data(); const claim = data as ResearchClaim; if (claim.id !== snapshot.id || (typeof data.versionId === "string" && data.versionId !== versionId)) throw new Error("Uma afirmação histórica é inconsistente."); return claim; }));
  const sources = sortById(sourceSnapshot.docs.map((snapshot) => { const data = snapshot.data(); const source = data as ResearchSource; if (source.id !== snapshot.id || (typeof data.versionId === "string" && data.versionId !== versionId)) throw new Error("Uma fonte histórica é inconsistente."); return source; }));
  const mediaCandidates = sortById(mediaSnapshot.docs.map((snapshot) => { const data = snapshot.data(); const media = data as ResearchMediaCandidate; if (media.id !== snapshot.id || (typeof data.versionId === "string" && data.versionId !== versionId)) throw new Error("Uma mídia histórica é inconsistente."); if (!sources.some((source) => source.id === media.sourceId)) throw new Error("Uma mídia histórica referencia uma fonte ausente."); return media; }));
  for (const claim of claims) if (claim.sourceIds.some((sourceId) => !sources.some((source) => source.id === sourceId))) throw new Error("Uma afirmação histórica referencia uma fonte ausente.");
  const validationRuns = runSnapshot.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() })) as unknown as ValidationRunRecord[];
  const validations = validationSnapshot.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() })) as unknown as PersistedValidationRecord[];
  const decisions = decisionSnapshot.docs.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }) as unknown as HistoricalDecision)
    .filter((decision) => decision.versionId === versionId)
    .sort((left, right) => Number(left.sequence) - Number(right.sequence) || left.id.localeCompare(right.id));
  if (decisions.some((decision) => !Number.isSafeInteger(Number(decision.sequence)) || decision.sequence < 1 || decision.actorUid === undefined)) throw new Error("A trilha de decisões históricas é inconsistente.");
  const states = deriveHistoricalItemStates(claims, mediaCandidates, decisions);
  const approvedCount = states.filter((item) => item.status === "approved").length;
  const rejectedCount = states.filter((item) => item.status === "rejected").length;
  const flaggedCount = states.filter((item) => item.status === "flagged").length;
  const pendingCount = states.length - approvedCount - rejectedCount - flaggedCount;
  return {
    latestVersionId: typeof root.latestVersionId === "string" ? root.latestVersionId : null,
    latestVersionNumber: Number(root.latestVersionNumber ?? 0), activeRequestId: typeof root.activeRequestId === "string" ? root.activeRequestId : null,
    reviewProjection: { versionId, state: pendingCount === states.length ? "not_started" : pendingCount === 0 ? "completed" : "in_progress", itemCount: states.length, pendingCount, approvedCount, rejectedCount, flaggedCount, itemStates: Object.fromEntries(states.filter((item) => item.status !== "pending").map((item) => [item.itemType + ":" + item.itemId, item.status as "approved" | "rejected" | "flagged"])), computedAt: null }, version, claims, sources, mediaCandidates,
    automatedValidation: selectAutomatedValidation(validationRuns, validations, versionId, version.contentHash, claims, sources), decisions,
  };
}

/**
 * Publishes a corrected claim as a new immutable version.
 * The source and media provenance is copied from the immutable parent version;
 * every claim/media receives a new identity linked to its parent item.
 */
export async function createHumanEditVersion(
  db: Firestore,
  input: CreateHumanEditVersionInput,
): Promise<CreateHumanEditVersionResult> {
  const { ownerUid, exerciseId, expectedVersionId, claimId, statement, evidenceSummary } = input;
  assertPathSegment(ownerUid, "ownerUid");
  assertPathSegment(exerciseId, "exerciseId");
  assertPathSegment(expectedVersionId, "expectedVersionId");
  assertPathSegment(claimId, "claimId");

  const rootPath = "users/" + ownerUid + "/exerciseEnrichments/" + exerciseId;
  const versionPath = rootPath + "/versions/" + expectedVersionId;
  const rootRef = doc(db, rootPath);
  const parentVersionRef = doc(db, versionPath);
  const [rootSnapshot, parentVersionSnapshot, claimSnapshot, sourceSnapshot, mediaSnapshot] = await Promise.all([
    getDoc(rootRef),
    getDoc(parentVersionRef),
    getDocs(collection(db, versionPath + "/claims")),
    getDocs(collection(db, versionPath + "/sources")),
    getDocs(collection(db, versionPath + "/mediaCandidates")),
  ]);
  if (!rootSnapshot.exists() || !parentVersionSnapshot.exists()) {
    throw new Error("A versão que você deseja editar não está mais disponível.");
  }

  const root = rootSnapshot.data();
  const parentData = parentVersionSnapshot.data();
  if (root.latestVersionId !== expectedVersionId) {
    throw new Error("Esta versão deixou de ser a mais recente. Atualize o painel antes de editar.");
  }
  if (root.activeRequestId !== null) {
    throw new Error("Há uma pesquisa em andamento para este exercício. Aguarde a conclusão antes de editar.");
  }
  if (Number(parentData.versionNumber) !== Number(root.latestVersionNumber)) {
    throw new Error("A sequência da versão atual está inconsistente.");
  }
  const projection = readProjection(root.reviewProjection);
  if (!projection || projection.versionId !== expectedVersionId) {
    throw new Error("O estado de revisão da versão atual não está disponível.");
  }

  const claims = claimSnapshot.docs.map((snapshot) => {
    const data = snapshot.data();
    if (data.id !== snapshot.id || data.versionId !== expectedVersionId) {
      throw new Error("Uma afirmação da versão atual está inconsistente.");
    }
    return data as ResearchClaim;
  });
  const sources: HumanEditSourceInput[] = sourceSnapshot.docs.map((snapshot) => {
    const data = snapshot.data();
    if (data.id !== snapshot.id || data.versionId !== expectedVersionId) {
      throw new Error("Uma fonte da versão atual está inconsistente.");
    }
    return {
      id: snapshot.id,
      title: String(data.title ?? ""),
      url: String(data.url ?? ""),
      excerpt: String(data.excerpt ?? ""),
      accessedAt: data.accessedAt,
      ...(typeof data.authorOrInstitution === "string" ? { authorOrInstitution: data.authorOrInstitution } : {}),
      licenseStatus: data.licenseStatus as "not-assessed",
    };
  });
  const mediaCandidates = mediaSnapshot.docs.map((snapshot) => {
    const data = snapshot.data();
    if (data.id !== snapshot.id || data.versionId !== expectedVersionId) {
      throw new Error("Uma referência de mídia da versão atual está inconsistente.");
    }
    return data as ResearchMediaCandidate;
  });

  const newVersionId = crypto.randomUUID().replaceAll("-", "");
  // The read model sorts child documents by ID; numbered suffixes retain the
  // parent's visible order while keeping every version's item identities new.
  const newClaimIds = claims.map((_, index) =>
    "claim-" + newVersionId + "-" + String(index + 1).padStart(2, "0"),
  );
  const newMediaIds = mediaCandidates.map((_, index) =>
    "media-" + newVersionId + "-" + String(index + 1).padStart(2, "0"),
  );
  const bundle = await buildHumanEditVersion({
    ownerUid,
    parent: {
      versionId: expectedVersionId,
      exerciseId,
      versionNumber: Number(parentData.versionNumber),
      exerciseNameAtGeneration: String(parentData.exerciseNameAtGeneration ?? ""),
      exerciseSnapshotHash: String(parentData.exerciseSnapshotHash ?? ""),
      locale: "pt-BR",
      summary: String(parentData.summary ?? ""),
      limitations: Array.isArray(parentData.limitations)
        ? parentData.limitations.filter((item): item is string => typeof item === "string")
        : [],
      generation: asRecord(parentData.generation, "Version generation metadata"),
    },
    versionId: newVersionId,
    editedClaimId: claimId,
    statement,
    evidenceSummary,
    claims,
    sources,
    mediaCandidates,
    newClaimIds,
    newMediaIds,
    createdAt: new Date(),
  });

  const nextItemCount = bundle.claims.length + bundle.mediaCandidates.length;
  if (nextItemCount > 32) throw new RangeError("A nova versão excede o limite de itens revisáveis.");
  const newVersionRef = doc(db, rootPath + "/versions/" + newVersionId);

  await runTransaction(db, async (transaction) => {
    // The parent version and all its children are create-only, so their
    // validated snapshot cannot change. The root is the serialization point.
    const currentRootSnapshot = await transaction.get(rootRef);
    if (!currentRootSnapshot.exists()) {
      throw new Error("A versão que você deseja editar não está mais disponível.");
    }
    const currentRoot = currentRootSnapshot.data();
    if (currentRoot.latestVersionId !== expectedVersionId ||
      Number(currentRoot.latestVersionNumber) !== bundle.version.versionNumber - 1) {
      throw new Error("Outra alteração publicou uma versão mais recente. Atualize o painel antes de editar.");
    }
    if (currentRoot.activeRequestId !== null) {
      throw new Error("Há uma pesquisa em andamento para este exercício. Aguarde a conclusão antes de editar.");
    }
    transaction.set(newVersionRef, bundle.version);
    for (const claim of bundle.claims) {
      transaction.set(doc(db, rootPath + "/versions/" + newVersionId + "/claims/" + claim.id), claim);
    }
    for (const source of bundle.sources) {
      transaction.set(doc(db, rootPath + "/versions/" + newVersionId + "/sources/" + source.id), source);
    }
    for (const media of bundle.mediaCandidates) {
      transaction.set(doc(db, rootPath + "/versions/" + newVersionId + "/mediaCandidates/" + media.id), media);
    }
    transaction.update(rootRef, {
      latestVersionId: newVersionId,
      latestVersionNumber: bundle.version.versionNumber,
      updatedAt: serverTimestamp(),
      reviewProjection: {
        versionId: newVersionId,
        state: "not_started",
        itemCount: nextItemCount,
        pendingCount: nextItemCount,
        approvedCount: 0,
        rejectedCount: 0,
        flaggedCount: 0,
        itemStates: {},
        computedAt: serverTimestamp(),
      },
    });
  });

  return { versionId: newVersionId, versionNumber: bundle.version.versionNumber };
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
