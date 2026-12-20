import type {
  ResearchClaim,
  ResearchMediaCandidate,
} from "./model.ts";

export interface HumanEditParentVersion {
  versionId: string;
  exerciseId: string;
  versionNumber: number;
  exerciseNameAtGeneration: string;
  exerciseSnapshotHash: string;
  locale: "pt-BR";
  summary: string;
  limitations: string[];
  generation: Record<string, unknown>;
}

export interface HumanEditSourceInput {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  accessedAt: unknown;
  authorOrInstitution?: string;
  licenseStatus: "not-assessed";
}

export interface HumanEditVersionInput {
  ownerUid: string;
  parent: HumanEditParentVersion;
  versionId: string;
  editedClaimId: string;
  statement: string;
  evidenceSummary: string;
  claims: ResearchClaim[];
  sources: HumanEditSourceInput[];
  mediaCandidates: ResearchMediaCandidate[];
  newClaimIds: string[];
  newMediaIds: string[];
  createdAt: Date;
}

export interface HumanEditedVersionBundle {
  version: {
    schemaVersion: 1;
    versionId: string;
    exerciseId: string;
    versionNumber: number;
    origin: "human-edit";
    parentVersionId: string;
    createdByUid: string;
    editedClaimId: string;
    claimCount: number;
    mediaCount: number;
    claimLineage: Record<string, string>;
    mediaLineage: Record<string, string>;
    sourceIds: string[];
    exerciseNameAtGeneration: string;
    exerciseSnapshotHash: string;
    locale: "pt-BR";
    summary: string;
    limitations: string[];
    generation: Record<string, unknown>;
    contentHash: string;
    createdAt: Date;
  };
  claims: Array<ResearchClaim & { versionId: string; parentClaimId: string }>;
  sources: Array<HumanEditSourceInput & { versionId: string; accessedAt: Date }>;
  mediaCandidates: Array<ResearchMediaCandidate & { versionId: string; parentMediaId: string }>;
}

const identifierPattern = /^[A-Za-z0-9_-]{1,128}$/;
const hashPattern = /^[a-f0-9]{64}$/;

function assertIdentifier(value: string, label: string): void {
  if (!identifierPattern.test(value)) throw new TypeError(label + " inválido.");
}

function assertText(value: string, maxLength: number, label: string): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) {
    throw new TypeError(label + " deve conter texto de até " + maxLength + " caracteres.");
  }
  return normalized;
}

function normalizeDate(value: unknown): Date {
  if (value instanceof Date && Number.isFinite(value.getTime())) return new Date(value.getTime());
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (Number.isFinite(parsed.getTime())) return parsed;
  }
  if (typeof value === "object" && value !== null && "toDate" in value &&
    typeof value.toDate === "function") {
    try {
      const parsed: unknown = value.toDate();
      if (parsed instanceof Date && Number.isFinite(parsed.getTime())) return new Date(parsed.getTime());
    } catch {
      // Invalid persisted timestamps are rejected below.
    }
  }
  throw new TypeError("A data de acesso de uma fonte está inválida.");
}

function stableValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, entry]) => entry !== undefined)
        .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
        .map(([key, entry]) => [key, stableValue(entry)]),
    );
  }
  return value;
}

function stableJson(value: unknown): string {
  return JSON.stringify(stableValue(value));
}

async function sha256(value: unknown): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("A geração segura do hash não está disponível neste navegador.");
  const bytes = new TextEncoder().encode(stableJson(value));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

/**
 * Creates a complete immutable human-edited version.
 * Existing sources keep their stable identities; claims and media receive
 * new identities linked to the item they descend from.
 */
export async function buildHumanEditVersion(
  args: HumanEditVersionInput,
): Promise<HumanEditedVersionBundle> {
  assertIdentifier(args.ownerUid, "UID do responsável");
  assertIdentifier(args.versionId, "Identificador da nova versão");
  assertIdentifier(args.parent.versionId, "Identificador da versão de origem");
  assertIdentifier(args.parent.exerciseId, "Identificador do exercício");
  assertIdentifier(args.editedClaimId, "Identificador da afirmação editada");

  if (args.versionId === args.parent.versionId) throw new TypeError("A nova versão precisa ter uma identidade própria.");
  if (!Number.isSafeInteger(args.parent.versionNumber) || args.parent.versionNumber < 1 ||
    !hashPattern.test(args.parent.exerciseSnapshotHash) ||
    !Number.isFinite(args.createdAt.getTime())) {
    throw new TypeError("Os metadados da versão de origem estão inválidos.");
  }
  if (args.claims.length < 1 || args.claims.length > 24 ||
    args.sources.length > 20 || args.mediaCandidates.length > 8 ||
    args.claims.length + args.mediaCandidates.length > 32) {
    throw new RangeError("O dossiê excede os limites de itens de uma versão.");
  }
  if (args.newClaimIds.length !== args.claims.length ||
    args.newMediaIds.length !== args.mediaCandidates.length) {
    throw new TypeError("Não foi possível gerar novas identidades para todos os itens.");
  }

  const editedStatement = assertText(args.statement, 700, "A afirmação");
  const editedEvidence = assertText(args.evidenceSummary, 1200, "A síntese de evidências");
  const parentClaimIds = new Set<string>();
  const sourceIds = new Set<string>();
  const mediaIds = new Set<string>();
  const originalClaims = new Map<string, ResearchClaim>();

  for (const claim of args.claims) {
    assertIdentifier(claim.id, "Identificador de afirmação");
    if (parentClaimIds.has(claim.id)) throw new TypeError("O dossiê contém afirmações duplicadas.");
    parentClaimIds.add(claim.id);
    originalClaims.set(claim.id, claim);
    if (!Array.isArray(claim.sourceIds) || claim.sourceIds.length > 8) {
      throw new TypeError("Uma afirmação contém referências de fonte inválidas.");
    }
  }
  const target = originalClaims.get(args.editedClaimId);
  if (!target) throw new TypeError("A afirmação selecionada não pertence à versão atual.");
  if (target.statement === editedStatement && target.evidenceSummary === editedEvidence) {
    throw new TypeError("Nenhuma alteração foi identificada nesta afirmação.");
  }

  const sourceDocuments = args.sources.map((source) => {
    assertIdentifier(source.id, "Identificador de fonte");
    if (sourceIds.has(source.id)) throw new TypeError("O dossiê contém fontes duplicadas.");
    if (!isHttpsUrl(source.url) || !source.title.trim() || source.title.length > 300 ||
      source.excerpt.length > 2400 || source.licenseStatus !== "not-assessed") {
      throw new TypeError("Uma fonte da versão atual está inválida.");
    }
    sourceIds.add(source.id);
    return {
      ...source,
      versionId: args.versionId,
      accessedAt: normalizeDate(source.accessedAt),
    };
  });

  for (const claim of args.claims) {
    if (claim.sourceIds.some((sourceId) => !sourceIds.has(sourceId))) {
      throw new TypeError("Uma afirmação referencia uma fonte que não pertence à versão atual.");
    }
  }

  const newClaimIdSet = new Set<string>();
  const claims = args.claims.map((claim, index) => {
    const id = args.newClaimIds[index];
    assertIdentifier(id, "Nova identidade de afirmação");
    if (newClaimIdSet.has(id) || parentClaimIds.has(id)) {
      throw new TypeError("As novas identidades de afirmação precisam ser únicas.");
    }
    newClaimIdSet.add(id);
    const isEdited = claim.id === args.editedClaimId;
    return {
      ...claim,
      id,
      parentClaimId: claim.id,
      versionId: args.versionId,
      statement: isEdited ? editedStatement : claim.statement,
      evidenceSummary: isEdited ? editedEvidence : claim.evidenceSummary,
    };
  });

  const newMediaIdSet = new Set<string>();
  const mediaCandidates = args.mediaCandidates.map((media, index) => {
    assertIdentifier(media.id, "Identificador de mídia");
    if (mediaIds.has(media.id)) throw new TypeError("O dossiê contém mídias duplicadas.");
    mediaIds.add(media.id);
    const id = args.newMediaIds[index];
    assertIdentifier(id, "Nova identidade de mídia");
    if (newMediaIdSet.has(id) || mediaIds.has(id)) {
      throw new TypeError("As novas identidades de mídia precisam ser únicas.");
    }
    newMediaIdSet.add(id);
    if (!sourceIds.has(media.sourceId) || !isHttpsUrl(media.url)) {
      throw new TypeError("Uma referência de mídia da versão atual está inválida.");
    }
    return {
      ...media,
      id,
      parentMediaId: media.id,
      versionId: args.versionId,
      reviewStatus: "pending-human-review" as const,
    };
  });

  const limitations = [...args.parent.limitations];
  if (limitations.length > 16 || limitations.some((item) => typeof item !== "string" || item.length > 500)) {
    throw new TypeError("As limitações da versão de origem estão inválidas.");
  }
  if (!args.parent.summary.trim() || args.parent.summary.length > 3000) {
    throw new TypeError("O resumo da versão de origem está inválido.");
  }

  const versionBase = {
    schemaVersion: 1 as const,
    versionId: args.versionId,
    exerciseId: args.parent.exerciseId,
    versionNumber: args.parent.versionNumber + 1,
    origin: "human-edit" as const,
    parentVersionId: args.parent.versionId,
    createdByUid: args.ownerUid,
    editedClaimId: args.editedClaimId,
    claimCount: claims.length,
    mediaCount: mediaCandidates.length,
    claimLineage: Object.fromEntries(claims.map((claim) => [claim.id, claim.parentClaimId])),
    mediaLineage: Object.fromEntries(mediaCandidates.map((media) => [media.id, media.parentMediaId])),
    sourceIds: sourceDocuments.map((source) => source.id),
    exerciseNameAtGeneration: args.parent.exerciseNameAtGeneration,
    exerciseSnapshotHash: args.parent.exerciseSnapshotHash,
    locale: "pt-BR" as const,
    summary: args.parent.summary,
    limitations,
    generation: { ...args.parent.generation },
    createdAt: new Date(args.createdAt.getTime()),
  };
  const contentHash = await sha256({
    version: versionBase,
    claims,
    sources: sourceDocuments,
    mediaCandidates,
  });

  return {
    version: { ...versionBase, contentHash },
    claims,
    sources: sourceDocuments,
    mediaCandidates,
  };
}
