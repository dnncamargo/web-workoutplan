"use client";

import { useState, useRef } from "react";
import { InlineNotice } from "@/components/ui/inline-notice";
import { useAuth } from "@/features/auth/auth-provider";
import {
  recordExerciseEnrichmentDecision,
  createHumanEditVersion,
  getExerciseEnrichment,
  getExerciseEnrichmentVersion,
  getExerciseEnrichmentVersions,
  type ExerciseEnrichmentView,
  type EnrichmentVersionHistory,
} from "@/features/enrichment/data/firestore-repository";
import type { ResearchClaim, ResearchSource } from "@/features/enrichment/domain/model";
import type { ValidationAssessment } from "@/features/enrichment/domain/validation-model";
import {
  type ReviewDecisionAction,
  type ReviewFlagCategory,
  type ReviewItemType,
} from "@/features/enrichment/domain/model";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import styles from "./exercise-enrichment-panel.module.css";

const flagCategories: { value: ReviewFlagCategory; label: string }[] = [
  { value: "incorrect_information", label: "Informação incorreta" },
  { value: "anatomy_biomechanics", label: "Erro anatômico/biomecânico" },
  { value: "unsuitable_source", label: "Fonte inadequada" },
  { value: "translation", label: "Erro de tradução" },
  { value: "media", label: "Mídia inadequada" },
  { value: "other", label: "Outro" },
];

type RequestStatus = {
  requestId: string;
  status: "running" | "succeeded" | "failed" | "indeterminate";
};

type FlagTarget = {
  itemType: ReviewItemType;
  itemId: string;
};

function messageForError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("permission") || message.includes("insufficient")) {
    return "A leitura ou a revisão não foi autorizada para esta conta.";
  }
  if (message.includes("network") || message.includes("fetch")) {
    return "Não foi possível conectar ao serviço. Verifique sua conexão e tente novamente.";
  }
  return message || "Não foi possível concluir a operação.";
}

function itemStatus(view: ExerciseEnrichmentView, itemType: ReviewItemType, itemId: string) {
  return view.reviewProjection?.itemStates?.[itemType + ":" + itemId] ?? "pending";
}

function topicLabel(topic: string): string {
  const labels: Record<string, string> = {
    execution: "Execução",
    musculature: "Musculatura",
    joints: "Articulações",
    biomechanics: "Biomecânica",
    safety: "Segurança",
  };
  return labels[topic] ?? topic;
}

function formatAccessedAt(value: unknown): string {
  let date: Date | null = null;
  if (value instanceof Date) date = value;
  else if (typeof value === "string") date = new Date(value);
  else if (typeof value === "object" && value !== null && "toDate" in value &&
    typeof value.toDate === "function") {
    date = value.toDate();
  }
  return date && Number.isFinite(date.getTime())
    ? date.toLocaleString("pt-BR")
    : "data não informada";
}

function statusLabel(status: string): string {
  switch (status) {
    case "approved": return "Aprovado";
    case "rejected": return "Rejeitado";
    case "flagged": return "Sinalizado";
    default: return "Pendente";
  }
}

function statusClass(status: string): string {
  switch (status) {
    case "approved": return styles.statusApproved;
    case "rejected": return styles.statusRejected;
    case "flagged": return styles.statusFlagged;
    default: return styles.statusPending;
  }
}

function confidenceLabel(value: string): string {
  return value === "high" ? "Confiança estimada alta"
    : value === "medium" ? "Confiança estimada média"
      : "Confiança estimada baixa";
}

const assessmentLabels: Record<ValidationAssessment, string> = {
  supported: "Sustentada",
  partially_supported: "Parcialmente sustentada",
  unsupported: "Sem suporte suficiente",
  contradicted: "Contradita",
  not_assessable: "Não foi possível avaliar",
};

function validationStateLabel(state: ExerciseEnrichmentView["automatedValidation"]["state"]): string {
  switch (state) {
    case "running": return "Em andamento";
    case "completed": return "Concluída";
    case "failed": return "Falha conhecida";
    case "indeterminate": return "Resultado indeterminado";
    default: return "Não solicitada";
  }
}

function friendlyLimitations(limitations: string[]): string[] {
  return limitations.map((item) => item.startsWith("validation_failed:")
    ? "O serviço não conseguiu concluir a análise desta versão."
    : item);
}

export function ExerciseEnrichmentPanel({
  ownerUid,
  exerciseId,
}: Readonly<{
  ownerUid: string;
  exerciseId: string;
}>) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState<ExerciseEnrichmentView | null>(null);
  const [loading, setLoading] = useState(false);
  const [researching, setResearching] = useState(false);
  const [validating, setValidating] = useState(false);
  const [savingItem, setSavingItem] = useState<string | null>(null);
  const [requestStatus, setRequestStatus] = useState<RequestStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [flagTarget, setFlagTarget] = useState<FlagTarget | null>(null);
  const [flagCategory, setFlagCategory] = useState<ReviewFlagCategory>("incorrect_information");
  const [flagNote, setFlagNote] = useState("");
  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);
  const [editedStatement, setEditedStatement] = useState("");
  const [editedEvidenceSummary, setEditedEvidenceSummary] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [versionHistory, setVersionHistory] = useState<EnrichmentVersionHistory | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const idempotencyKey = useRef<string | null>(null);

  async function loadEnrichment(options: { preserveError?: boolean } = {}) {
    if (!user || user.uid !== ownerUid) {
      setError("Entre com a conta proprietária para consultar o enriquecimento.");
      return;
    }
    setLoading(true);
    if (!options.preserveError) setError(null);
    try {
      const result = await getExerciseEnrichment(
        getFirebaseFirestore(),
        ownerUid,
        exerciseId,
      );
      setView(result);
      if (result?.latestVersionId) setSelectedVersionId(result.latestVersionId);
      const history = await getExerciseEnrichmentVersions(getFirebaseFirestore(), ownerUid, exerciseId);
      setVersionHistory(history);
      if (result?.latestVersionId) {
        setView(await getExerciseEnrichmentVersion(getFirebaseFirestore(), ownerUid, exerciseId, result.latestVersionId));
      }
      if (result?.activeRequestId) {
        setRequestStatus((current) => current?.requestId === result.activeRequestId
          ? current
          : { requestId: result.activeRequestId as string, status: "running" });
      }
    } catch (loadError) {
      if (!options.preserveError) setError(messageForError(loadError));
    } finally {
      setLoading(false);
    }
  }

  async function selectVersion(versionId: string) {
    if (!versionId || versionId === selectedVersionId && view?.version?.versionId === versionId) return;
    setSelectedVersionId(versionId);
    setHistoryLoading(true);
    setError(null);
    try {
      const details = await getExerciseEnrichmentVersion(getFirebaseFirestore(), ownerUid, exerciseId, versionId);
      setView(details);
    } catch (loadError) {
      setError(messageForError(loadError));
    } finally {
      setHistoryLoading(false);
    }
  }

  async function toggleExpanded() {
    const next = !expanded;
    setExpanded(next);
    if (next && !view) await loadEnrichment();
  }

  async function startResearch() {
    if (!user || user.uid !== ownerUid || (view?.latestVersionId && selectedVersionId !== view.latestVersionId) || researching) return;
    setResearching(true);
    setError(null);
    setFeedback(null);
    const key = idempotencyKey.current ?? crypto.randomUUID();
    idempotencyKey.current = key;

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/exercises/enrichment/research", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify({ exerciseId }),
      });
      const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
      const status = typeof payload.status === "string" ? payload.status : "";

      if (response.status === 201 || status === "succeeded") {
        idempotencyKey.current = null;
        setRequestStatus(null);
        setFeedback("Pesquisa concluída. A nova versão está disponível para revisão.");
        await loadEnrichment();
      } else if (response.status === 202 || payload.error === "research_in_progress") {
        const requestId = typeof payload.requestId === "string" ? payload.requestId : null;
        setRequestStatus(requestId ? { requestId, status: "running" } : null);
        setFeedback("A pesquisa está em andamento. Consulte o estado antes de iniciar outra.");
      } else if (response.status === 504 || status === "indeterminate") {
        const requestId = typeof payload.requestId === "string" ? payload.requestId : null;
        setRequestStatus(requestId ? { requestId, status: "indeterminate" } : null);
        setError("Não foi possível confirmar o resultado externo. A solicitação não será repetida automaticamente; consulte seu estado.");
      } else if (status === "failed") {
        setRequestStatus(
          typeof payload.requestId === "string"
            ? { requestId: payload.requestId, status: "failed" }
            : null,
        );
        idempotencyKey.current = null;
        setError("A pesquisa falhou. Você pode iniciar uma nova tentativa deliberadamente.");
      } else {
        setError(response.status === 429
          ? "O limite de pesquisas deste período foi alcançado."
          : response.status === 503
            ? "O serviço de pesquisa ainda não está configurado neste ambiente."
            : "A pesquisa não pôde ser iniciada. Confira o estado e tente novamente.");
      }
    } catch {
      setError("A conexão foi interrompida antes da confirmação. Uma nova tentativa usará a mesma chave de idempotência.");
    } finally {
      setResearching(false);
    }
  }

  async function checkRequestStatus() {
    if (!user || !requestStatus || researching) return;
    setResearching(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const query = new URLSearchParams({ exerciseId, requestId: requestStatus.requestId });
      const response = await fetch("/api/exercises/enrichment/research?" + query.toString(), {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
      if (!response.ok) throw new Error("Não foi possível consultar o estado da pesquisa.");
      const status = payload.status;
      if (status === "succeeded") {
        idempotencyKey.current = null;
        setRequestStatus({ requestId: requestStatus.requestId, status: "succeeded" });
        setFeedback("Pesquisa concluída. Atualizando o dossiê…");
        await loadEnrichment();
      } else if (status === "failed") {
        idempotencyKey.current = null;
        setRequestStatus({ requestId: requestStatus.requestId, status: "failed" });
        setError("A pesquisa terminou com falha. Uma nova pesquisa exige uma ação deliberada.");
      } else if (status === "indeterminate") {
        setRequestStatus({ requestId: requestStatus.requestId, status: "indeterminate" });
        setError("O resultado continua indeterminado. Não inicie outra chamada com uma nova chave automaticamente.");
      } else {
        setRequestStatus({ requestId: requestStatus.requestId, status: "running" });
        setFeedback("A solicitação continua em andamento.");
      }
    } catch (checkError) {
      setError(messageForError(checkError));
    } finally {
      setResearching(false);
    }
  }

  async function startValidation() {
    if (!user || user.uid !== ownerUid || !view?.latestVersionId || selectedVersionId !== view.latestVersionId || validating) return;
    setValidating(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/exercises/enrichment/validate", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId, versionId: view.latestVersionId }),
      });
      if (response.status === 200 || response.status === 201) {
        setFeedback("Parecer automatizado concluído. Atualizando a leitura…");
      } else if (response.status === 202) {
        setFeedback("A validação desta versão está em andamento.");
      } else if (response.status === 502) {
        setError("A validação terminou sem um parecer utilizável. Você pode consultar novamente o estado desta versão.");
      } else if (response.status === 503) {
        setError("O serviço de validação está indisponível no momento.");
      } else if (response.status === 504) {
        setError("Não foi possível confirmar o resultado da validação. O estado será mantido sem iniciar outra execução automaticamente.");
      } else {
        setError("Não foi possível iniciar a validação desta versão.");
      }
      await loadEnrichment({ preserveError: true });
    } catch {
      setError("A conexão foi interrompida durante a solicitação. Atualize o estado antes de decidir iniciar outra validação.");
      await loadEnrichment({ preserveError: true });
    } finally {
      setValidating(false);
    }
  }

  function beginClaimEdit(claim: ResearchClaim) {
    if (!view?.latestVersionId || selectedVersionId !== view.latestVersionId) return;
    setError(null);
    setFeedback(null);
    setEditingClaimId(claim.id);
    setEditedStatement(claim.statement);
    setEditedEvidenceSummary(claim.evidenceSummary);
  }

  function cancelClaimEdit() {
    if (savingEdit) return;
    setEditingClaimId(null);
    setEditedStatement("");
    setEditedEvidenceSummary("");
  }

  async function saveClaimEdit(claimId: string) {
    if (!user || user.uid !== ownerUid || !view?.latestVersionId || selectedVersionId !== view.latestVersionId || savingEdit) return;
    if (!editedStatement.trim() || !editedEvidenceSummary.trim()) {
      setError("Preencha a afirmação e a síntese de evidências.");
      return;
    }
    setSavingEdit(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await createHumanEditVersion(getFirebaseFirestore(), {
        ownerUid,
        exerciseId,
        expectedVersionId: view.latestVersionId,
        claimId,
        statement: editedStatement,
        evidenceSummary: editedEvidenceSummary,
      });
      setEditingClaimId(null);
      setEditedStatement("");
      setEditedEvidenceSummary("");
      setFeedback("Edição publicada como versão " + result.versionNumber + ". A versão anterior foi preservada e os itens da nova versão aguardam revisão.");
      await loadEnrichment();
    } catch (saveError) {
      setError(messageForError(saveError));
    } finally {
      setSavingEdit(false);
    }
  }

  async function saveDecision(
    itemType: ReviewItemType,
    itemId: string,
    action: ReviewDecisionAction,
    category?: ReviewFlagCategory,
    note?: string,
  ) {
    if (!user || user.uid !== ownerUid || !view?.latestVersionId || selectedVersionId !== view.latestVersionId) return;
    const key = itemType + ":" + itemId;
    setSavingItem(key);
    setError(null);
    setFeedback(null);
    try {
      const projection = await recordExerciseEnrichmentDecision(getFirebaseFirestore(), {
        ownerUid,
        exerciseId,
        versionId: view.latestVersionId,
        itemType,
        itemId,
        action,
        ...(category ? { flagCategory: category } : {}),
        ...(note?.trim() ? { note: note.trim() } : {}),
      });
      setView((current) => current ? { ...current, reviewProjection: projection } : current);
      setFlagTarget(null);
      setFlagNote("");
      setFeedback("Decisão registrada no histórico desta versão.");
    } catch (saveError) {
      setError(messageForError(saveError));
      await loadEnrichment();
    } finally {
      setSavingItem(null);
    }
  }

  function openFlagEditor(itemType: ReviewItemType, itemId: string) {
    setFlagTarget({ itemType, itemId });
    setFlagCategory(itemType === "media" ? "media" : "incorrect_information");
    setFlagNote("");
  }

  const sourceById = new Map<string, ResearchSource>(
    (view?.sources ?? []).map((source) => [source.id, source] as const),
  );
  const hasPendingRequest = requestStatus?.status === "running" || requestStatus?.status === "indeterminate";
  const canStartResearch = !researching &&
    (!requestStatus || requestStatus.status === "failed" || requestStatus.status === "succeeded");

  function renderDecisionControls(itemType: ReviewItemType, itemId: string) {
    if (!view) return null;
    const status = itemStatus(view, itemType, itemId);
    const key = itemType + ":" + itemId;
    const busy = savingItem === key;
    const isFlagTarget = flagTarget?.itemType === itemType && flagTarget.itemId === itemId;
    return (
      <div className={styles.reviewControls}>
        <div className={styles.reviewStatusLine}>
          <span className={styles.reviewLabel}>Revisão humana</span>
          <span className={statusClass(status)}>{statusLabel(status)}</span>
        </div>
        <div className={styles.actionRow}>
          <button type="button" className={styles.actionButton} disabled={selectedVersionId !== view.latestVersionId || Boolean(savingItem) || savingEdit || editingClaimId !== null} onClick={() => void saveDecision(itemType, itemId, "approve")}>
            {busy ? "Salvando…" : "Aprovar"}
          </button>
          <button type="button" className={styles.actionButton} disabled={selectedVersionId !== view.latestVersionId || Boolean(savingItem) || savingEdit || editingClaimId !== null} onClick={() => void saveDecision(itemType, itemId, "reject")}>
            Rejeitar
          </button>
          <button type="button" className={styles.flagButton} disabled={selectedVersionId !== view.latestVersionId || Boolean(savingItem) || savingEdit || editingClaimId !== null} onClick={() => openFlagEditor(itemType, itemId)}>
            Sinalizar
          </button>
        </div>
        {isFlagTarget && (
          <div className={styles.flagEditor}>
            <label>
              <span>Motivo</span>
              <select value={flagCategory} onChange={(event) => setFlagCategory(event.currentTarget.value as ReviewFlagCategory)}>
                {flagCategories.map((category) => <option value={category.value} key={category.value}>{category.label}</option>)}
              </select>
            </label>
            <label>
              <span>Observação <small>Opcional</small></span>
              <textarea value={flagNote} maxLength={1000} rows={2} onChange={(event) => setFlagNote(event.currentTarget.value)} placeholder="Contexto adicional, se necessário" />
            </label>
            <div className={styles.flagActions}>
              <button type="button" className={styles.actionButton} onClick={() => setFlagTarget(null)}>Cancelar</button>
              <button type="button" className={styles.flagButton} disabled={Boolean(savingItem)} onClick={() => void saveDecision(itemType, itemId, "flag", flagCategory, flagNote)}>Confirmar sinalização</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className={styles.panel} aria-label={"Enriquecimento de " + exerciseId}>
      <button
        className={styles.toggleButton}
        type="button"
        aria-expanded={expanded}
        onClick={() => void toggleExpanded()}
      >
        <span>Enriquecimento por IA</span>
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>

      {expanded && (
        <div className={styles.content}>
          <header className={styles.header}>
            <div>
              <h3>Conteúdo complementar</h3>
              <p>Afirmações, fontes e referências para sua revisão. Nada é aprovado automaticamente.</p>
            </div>
            <button className={styles.textButton} type="button" onClick={() => void loadEnrichment()} disabled={loading || researching || validating || savingEdit}>
              Atualizar
            </button>
          </header>

          {versionHistory && versionHistory.versions.length > 0 && (
            <section className={styles.history} aria-label="Histórico de versões">
              <div className={styles.historyHeader}><h4>Histórico de versões</h4><span>{versionHistory.versions.length} versão{versionHistory.versions.length === 1 ? "" : "s"}</span></div>
              <div className={styles.historyList}>
                {versionHistory.versions.map((version) => {
                  const current = version.versionId === versionHistory.currentVersionId;
                  const selected = version.versionId === selectedVersionId;
                  return <button type="button" key={version.versionId} className={selected ? styles.historyEntrySelected : styles.historyEntry} onClick={() => void selectVersion(version.versionId)} aria-pressed={selected}>
                    <span><strong>Versão {version.versionNumber}</strong> · {version.origin === "human-edit" ? "Edição humana" : "Pesquisa"}{current ? " · Atual" : ""}</span>
                    <small>{formatAccessedAt(version.createdAt)}{version.parentVersionId ? " · derivada de " + version.parentVersionId : ""}</small>
                  </button>;
                })}
              </div>
            </section>
          )}

          {error && <InlineNotice tone="error">{error}</InlineNotice>}
          {feedback && <InlineNotice tone="success">{feedback}</InlineNotice>}
          {loading && <p className={styles.stateMessage} role="status">Carregando enriquecimento…</p>}
          {historyLoading && <p className={styles.stateMessage} role="status">Carregando detalhes da versão…</p>}

          {requestStatus && (
            <div className={styles.requestNotice}>
              <span>
                {requestStatus.status === "running" ? "Pesquisa em andamento."
                  : requestStatus.status === "indeterminate" ? "Resultado externo indeterminado."
                    : requestStatus.status === "failed" ? "Pesquisa encerrada com falha."
                      : "Pesquisa concluída."}
              </span>
              {(requestStatus.status === "running" || requestStatus.status === "indeterminate") && (
                <button type="button" className={styles.textButton} onClick={() => void checkRequestStatus()} disabled={researching}>
                  Consultar estado
                </button>
              )}
            </div>
          )}

          {!loading && !view?.version && (
            <div className={styles.empty}>
              <p>{view?.activeRequestId
                ? "Há uma solicitação registrada para este exercício."
                : "Este exercício ainda não possui um dossiê de enriquecimento."}</p>
              <button type="button" className={styles.primaryButton} onClick={() => void startResearch()} disabled={!canStartResearch || hasPendingRequest}>
                {researching ? "Pesquisando…" : "Pesquisar exercício"}
              </button>
            </div>
          )}

          {!loading && view?.version && (
            <>
              {selectedVersionId !== view.latestVersionId && <div className={styles.readOnlyNotice}>Consulta histórica somente leitura. Esta versão não pode ser editada, aprovada, rejeitada, sinalizada ou validada.</div>}
              <div className={styles.versionHeading}>
                <div>
                  <span className={styles.eyebrow}>
                    VERSÃO {view.version.versionNumber}
                    {view.version.origin === "human-edit" ? " · EDIÇÃO HUMANA" : ""}
                  </span>
                  <h4>{view.version.exerciseNameAtGeneration}</h4>
                  {view.version.origin === "human-edit" && (
                    <p className={styles.versionOrigin}>
                      Editada por você em {formatAccessedAt(view.version.createdAt)} · derivada da versão {view.version.versionNumber - 1}.
                    </p>
                  )}
                </div>
                <span className={styles.versionState}>
                  {view.reviewProjection?.state === "completed" ? "Revisão concluída"
                    : view.reviewProjection?.state === "in_progress" ? "Revisão em andamento"
                      : "Aguardando revisão"}
                </span>
              </div>
              <p className={styles.summary}>{view.version.summary}</p>

              <section className={styles.validation} aria-label="Parecer automatizado" aria-live="polite">
                <div className={styles.validationHeader}>
                  <div>
                    <span className={styles.eyebrow}>PARECER AUTOMATIZADO · INFORMATIVO</span>
                    <p className={styles.validationState}>{validationStateLabel(view.automatedValidation.state)}</p>
                  </div>
                  <button type="button" className={styles.secondaryButton} onClick={() => void startValidation()} disabled={selectedVersionId !== view.latestVersionId || validating || savingEdit || editingClaimId !== null || view.automatedValidation.state === "running" || !user || user.uid !== ownerUid}>
                    {validating ? "Solicitando…" : view.automatedValidation.state === "running" ? "Validação em andamento" : "Validar afirmações"}
                  </button>
                </div>
                {view.automatedValidation.state === "running" && <p className={styles.stateMessage}>A análise textual desta versão está em andamento. Atualize o painel para consultar o resultado.</p>}
                {view.automatedValidation.state === "failed" && <p className={styles.stateMessage}>A validação não conseguiu produzir um parecer para esta versão.</p>}
                {view.automatedValidation.state === "indeterminate" && <p className={styles.stateMessage}>A solicitação foi iniciada, mas o resultado não pôde ser confirmado. Nenhuma nova execução automática será iniciada.</p>}
                {view.automatedValidation.state === "not_requested" && <p className={styles.stateMessage}>Ainda não há análise automatizada para esta versão.</p>}
                {view.automatedValidation.state === "completed" && view.automatedValidation.validation && (() => {
                  const validation = view.automatedValidation.validation;
                  const assessments = new Map(validation.claimAssessments.map((item) => [item.claimId, item]));
                  return <div className={styles.validationBody}>
                    <p className={styles.summary}>{validation.summary}</p>
                    <p className={styles.validationMeta}>Modelo: {validation.model} · Validado em {formatAccessedAt(validation.createdAt)}</p>
                    {friendlyLimitations(validation.limitations).length > 0 && <div className={styles.validationLimitations}><strong>Limitações</strong>{friendlyLimitations(validation.limitations).map((item, index) => <p key={index}>{item}</p>)}</div>}
                    {view.claims.map((claim) => {
                      const assessment = assessments.get(claim.id);
                      if (!assessment) return null;
                      return <article className={styles.validationClaim} key={claim.id}>
                        <strong>{claim.statement}</strong>
                        <span className={styles.assessment}>{assessmentLabels[assessment.assessment]}</span>
                        <p>{assessment.summary}</p>
                        {assessment.sourceIds.length > 0 && <div className={styles.validationSources}><span>Fontes consultadas</span>{assessment.sourceIds.map((sourceId) => {
                          const source = sourceById.get(sourceId);
                          return source ? <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a> : null;
                        })}</div>}
                      </article>;
                    })}
                  </div>;
                })()}
                <p className={styles.validationFootnote}>Este parecer automatizado não aprova nem rejeita conteúdo e não altera a revisão humana.</p>
              </section>

              {view.version.limitations.length > 0 && (
                <section className={styles.limitations} aria-label="Limitações da pesquisa">
                  <h5>Limitações e lacunas</h5>
                  {view.version.limitations.map((limitation, index) => <p key={index}>{limitation}</p>)}
                </section>
              )}

              <section className={styles.itemsSection} aria-labelledby={"claims-" + exerciseId}>
                <h5 id={"claims-" + exerciseId}>Afirmações</h5>
                {view.claims.length === 0 && <p className={styles.stateMessage}>A pesquisa não produziu afirmações utilizáveis.</p>}
                {view.claims.map((claim) => {
                  const linkedSources = claim.sourceIds.map((id) => sourceById.get(id)).filter((source) => source !== undefined);
                  return (
                    <article className={styles.item} key={claim.id}>
                      <div className={styles.itemHeader}>
                        <span className={styles.topic}>{topicLabel(claim.topic)}</span>
                        <span className={styles.confidence}>{confidenceLabel(claim.agentConfidence)}</span>
                      </div>
                      <p className={styles.statement}>{claim.statement}</p>
                      <p className={styles.evidence}>{claim.evidenceSummary}</p>
                      {claim.evidenceStatus === "insufficient" && <p className={styles.warning}>Evidência insuficiente vinculada pelo pesquisador.</p>}
                      <details className={styles.sources}>
                        <summary>Fontes relacionadas ({linkedSources.length})</summary>
                        {linkedSources.map((source) => (
                          <div className={styles.source} key={source.id}>
                            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>
                            <p>{source.excerpt || "Trecho não fornecido."}</p>
                            <small>Licença não avaliada · acesso {formatAccessedAt(source.accessedAt)}</small>
                          </div>
                        ))}
                      </details>
                      {editingClaimId === claim.id ? (
                        <form
                          className={styles.claimEditForm}
                          onSubmit={(event) => {
                            event.preventDefault();
                            void saveClaimEdit(claim.id);
                          }}
                        >
                          <label>
                            <span>Afirmação corrigida</span>
                            <textarea
                              value={editedStatement}
                              maxLength={700}
                              rows={3}
                              onChange={(event) => setEditedStatement(event.currentTarget.value)}
                              required
                            />
                          </label>
                          <label>
                            <span>Síntese de evidências</span>
                            <textarea
                              value={editedEvidenceSummary}
                              maxLength={1200}
                              rows={3}
                              onChange={(event) => setEditedEvidenceSummary(event.currentTarget.value)}
                              required
                            />
                          </label>
                          <p>Salvar cria uma nova versão; esta afirmação e suas decisões anteriores permanecem preservadas no histórico.</p>
                          <div className={styles.claimEditActions}>
                            <button type="button" className={styles.secondaryButton} onClick={cancelClaimEdit} disabled={savingEdit}>
                              Cancelar
                            </button>
                            <button type="submit" className={styles.primaryButton} disabled={savingEdit || !editedStatement.trim() || !editedEvidenceSummary.trim()}>
                              {savingEdit ? "Publicando versão…" : "Salvar nova versão"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className={styles.secondaryButton}
                          onClick={() => beginClaimEdit(claim)}
                          disabled={selectedVersionId !== view.latestVersionId || !user || user.uid !== ownerUid || savingEdit || Boolean(savingItem)}
                        >
                          Editar afirmação
                        </button>
                      )}
                      {renderDecisionControls("claim", claim.id)}
                    </article>
                  );
                })}
              </section>

              <section className={styles.decisions} aria-label="Trilha de decisões humanas">
                <h5>Trilha de decisões humanas</h5>
                {(!view.decisions || view.decisions.length === 0) && <p className={styles.stateMessage}>Nenhuma decisão registrada nesta versão.</p>}
                {view.decisions?.map((decision) => <article className={styles.decision} key={decision.id}><strong>Decisão #{decision.sequence} — {decision.action === "approve" ? "Aprovada" : decision.action === "reject" ? "Rejeitada" : "Sinalizada"}</strong><span>{decision.itemType === "claim" ? "Afirmação" : "Mídia"} · {decision.itemId} · {formatAccessedAt(decision.createdAt)}</span>{decision.flagCategory && <span>Categoria: {decision.flagCategory}</span>}{decision.note && <p>{decision.note}</p>}<small>Responsável: {decision.actorUid === ownerUid ? "Você" : decision.actorUid}</small></article>)}
              </section>

              <section className={styles.itemsSection} aria-labelledby={"media-" + exerciseId}>
                <h5 id={"media-" + exerciseId}>Referências visuais e audiovisuais</h5>
                <p className={styles.licenseNotice}>A aprovação aqui é editorial. Ela não libera direitos de uso; as licenças permanecem não avaliadas.</p>
                {view.mediaCandidates.length === 0 && <p className={styles.stateMessage}>Nenhuma referência visual foi identificada.</p>}
                {view.mediaCandidates.map((media) => {
                  const source = sourceById.get(media.sourceId);
                  return (
                    <article className={styles.item} key={media.id}>
                      <div className={styles.itemHeader}>
                        <span className={styles.topic}>{media.kind === "video" ? "Vídeo" : "Imagem"}</span>
                        <span className={styles.confidence}>Referência externa</span>
                      </div>
                      <p className={styles.statement}>{media.title}</p>
                      <div className={styles.mediaLinks}>
                        <a href={media.url} target="_blank" rel="noopener noreferrer">Abrir referência</a>
                        {source && <a href={source.url} target="_blank" rel="noopener noreferrer">Página de origem: {source.title}</a>}
                      </div>
                      {renderDecisionControls("media", media.id)}
                    </article>
                  );
                })}
              </section>

              <div className={styles.researchFooter}>
                <button type="button" className={styles.secondaryButton} onClick={() => void startResearch()} disabled={selectedVersionId !== view.latestVersionId || !canStartResearch || hasPendingRequest || savingEdit || editingClaimId !== null}>
                  {researching ? "Pesquisando…" : "Solicitar nova pesquisa"}
                </button>
                <span>
                  {view.version.origin === "human-edit"
                    ? "Versão editada manualmente · conteúdo original preservado na versão anterior."
                    : "Pesquisa sob demanda · " + String(view.version.generation.model ?? "modelo não informado")}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
