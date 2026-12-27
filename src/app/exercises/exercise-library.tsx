"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { InlineNotice } from "@/components/ui/inline-notice";
import { Icon } from "@/components/ui/icon";
import { getConfiguredOwnerUid, useAuth } from "@/features/auth/auth-provider";
import {
  listExercises,
  listPublicExerciseCatalog,
  saveExercise,
  deleteExercise,
} from "@/features/exercises/data/firestore-repository";
import { listWorkoutSheets } from "@/features/workouts/data/firestore-repository";
import { groupExercisesByPrimaryClassification, type ExercisePrimaryClassification, type ExerciseClassificationGroup } from "@/features/exercises/domain/model";
import { ExerciseEnrichmentPanel } from "@/features/enrichment/ui/exercise-enrichment-panel";
import type {
  Exercise,
  ExerciseId,
  ExerciseStepId,
  ExerciseExecutionDefinition,
  OwnerId,
} from "@/features/exercises/domain/model";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import styles from "./exercises.module.css";

type StepDraft = { id: ExerciseStepId; name: string; instruction: string };
type ExerciseDraft = {
  id?: ExerciseId;
  name: string;
  classificationKind: "" | ExercisePrimaryClassification["kind"];
  classificationName: string;
  execution: "single" | "conjugated";
  steps: StepDraft[];
};

function newStep(): StepDraft {
  return { id: crypto.randomUUID() as ExerciseStepId, name: "", instruction: "" };
}

function createDraft(exercise?: Exercise): ExerciseDraft {
  return {
    id: exercise?.id,
    name: exercise?.name ?? "",
    classificationKind: exercise?.primaryClassification?.kind ?? "",
    classificationName: exercise?.primaryClassification?.name ?? "",
    execution: exercise?.execution.kind ?? "single",
    steps: exercise?.execution.kind === "conjugated"
      ? exercise.execution.steps.map((step) => ({ id: step.id, name: step.name, instruction: step.instruction ?? "" }))
      : [newStep(), newStep()],
  };
}

function describeExercise(exercise: Exercise): string {
  return exercise.execution.kind === "conjugated" ? "Execução conjugada" : "Execução simples";
}

function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("referenced by a workout sheet")) {
    return "Este exercício está vinculado a uma ficha. Remova-o das fichas antes de excluí-lo.";
  }
  if (message.includes("permission") || message.includes("insufficient")) {
    return "A operação não foi autorizada. Confirme se esta é a conta proprietária.";
  }
  return message || "Não foi possível concluir a operação. Tente novamente.";
}

export function ExerciseLibrary() {
  const { user, loading: authLoading } = useAuth();
  const ownerUid = getConfiguredOwnerUid();
  const ownerMatches = Boolean(user && ownerUid && user.uid === ownerUid);
  const [personalExercises, setPersonalExercises] = useState<Exercise[]>([]);
  const [catalogExercises, setCatalogExercises] = useState<Exercise[]>([]);
  const [referencedExerciseIds, setReferencedExerciseIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<ExerciseDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [exercisePendingDeletion, setExercisePendingDeletion] = useState<Exercise | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (exercisePendingDeletion && !dialog.open) dialog.showModal();
    else if (!exercisePendingDeletion && dialog.open) dialog.close();
  }, [exercisePendingDeletion]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return null;
      setLoading(true);
      setError(null);
      if (!ownerMatches) setDraft(null);
      const db = getFirebaseFirestore();
      return Promise.all([
        listPublicExerciseCatalog(db),
        ownerMatches && user ? listExercises(db, user.uid as OwnerId) : Promise.resolve([] as Exercise[]),
        ownerMatches && user ? listWorkoutSheets(db, user.uid as OwnerId) : Promise.resolve([]),
      ] as const);
    })
      .then((result) => {
        if (!active || !result) return;
        const [catalog, personal, sheets] = result;
        setCatalogExercises(catalog);
        setPersonalExercises(personal);
        setReferencedExerciseIds(new Set(sheets.flatMap((sheet) => sheet.circuits.flatMap((circuit) => circuit.placements.map((placement) => placement.exerciseId)))));
      })
      .catch((loadError: unknown) => {
        if (active) setError(friendlyError(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [authLoading, ownerMatches, user]);

  const filteredPersonal = useMemo(() => groupExercisesByPrimaryClassification(personalExercises.filter((exercise) =>
    exercise.name.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"))
  )), [personalExercises, search]);
  const filteredCatalog = useMemo(() => groupExercisesByPrimaryClassification(catalogExercises.filter((exercise) =>
    exercise.name.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"))
  )), [catalogExercises, search]);
  const exerciseIsReferenced = Boolean(draft?.id && referencedExerciseIds.has(draft.id));

  function startNew() {
    setFeedback(null);
    setError(null);
    setDraft(createDraft());
  }

  function startEdit(exercise: Exercise) {
    setFeedback(null);
    setError(null);
    setDraft(createDraft(exercise));
  }

  function updateDraft(patch: Partial<ExerciseDraft>) {
    setDraft((current) => current ? { ...current, ...patch } : current);
  }

  function changeExecution(kind: "single" | "conjugated") {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        execution: kind,
        steps: kind === "single"
          ? current.steps
          : current.steps.length >= 2 ? current.steps : [newStep(), newStep()],
      };
    });
  }

  function updateStep(index: number, patch: Partial<StepDraft>) {
    setDraft((current) => current ? {
      ...current,
      steps: current.steps.map((step, stepIndex) => stepIndex === index ? { ...step, ...patch } : step),
    } : current);
  }

  function addStep() {
    setDraft((current) => current ? { ...current, steps: [...current.steps, newStep()] } : current);
  }

  function removeStep(index: number) {
    setDraft((current) => current ? { ...current, steps: current.steps.filter((_, stepIndex) => stepIndex !== index) } : current);
  }

  async function reloadPersonalExercises() {
    if (!ownerMatches || !user) return;
    const personal = await listExercises(getFirebaseFirestore(), user.uid as OwnerId);
    setPersonalExercises(personal);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !ownerMatches || !user) return;
    setError(null);
    setFeedback(null);
    if (!draft.name.trim()) {
      setError("Informe o nome do exercício.");
      return;
    }
    if (!draft.classificationKind || !draft.classificationName.trim()) {
      setError("Informe a classificação primária do exercício (músculo ou grupo muscular).");
      return;
    }
    if (draft.execution === "conjugated" &&
      (draft.steps.length < 2 || draft.steps.some((step) => !step.name.trim()))) {
      setError("Um exercício conjugado precisa ter pelo menos duas etapas, todas com nome.");
      return;
    }

    const existing = personalExercises.find((exercise) => exercise.id === draft.id);
    const execution: ExerciseExecutionDefinition = draft.execution === "single"
      ? { kind: "single" }
      : {
          kind: "conjugated",
          steps: draft.steps.map((step) => ({
            id: step.id,
            name: step.name.trim(),
            ...(step.instruction.trim() ? { instruction: step.instruction.trim() } : {}),
          })),
        };
    const exercise: Exercise = {
      ...(existing?.anatomy ? { anatomy: existing.anatomy } : {}),
      ...(existing?.biomechanics ? { biomechanics: existing.biomechanics } : {}),
      id: draft.id ?? crypto.randomUUID() as ExerciseId,
      name: draft.name.trim(),
      primaryClassification: {
        kind: draft.classificationKind,
        name: draft.classificationName.trim(),
      },
      execution,
    };

    setSaving(true);
    try {
      await saveExercise(getFirebaseFirestore(), user.uid as OwnerId, exercise);
      await reloadPersonalExercises();
      setDraft(null);
      setFeedback(existing ? "Exercício atualizado." : "Exercício cadastrado.");
    } catch (saveError: unknown) {
      setError(friendlyError(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(exercise: Exercise) {
    if (!ownerMatches || !user) return;
    setError(null);
    setFeedback(null);
    try {
      const removed = await deleteExercise(getFirebaseFirestore(), user.uid as OwnerId, exercise.id);
      await reloadPersonalExercises();
      setFeedback(removed ? "Exercício excluído." : "O exercício já não estava cadastrado.");
    } catch (deleteError: unknown) {
      setError(friendlyError(deleteError));
    }
  }

  function renderExercise(exercise: Exercise, personal: boolean) {
    return (
      <div className={styles.exerciseEntry} key={(personal ? "personal-" : "catalog-") + exercise.id}>
        <article className={styles.exerciseRow}>
          <div className={styles.exerciseCopy}>
            <strong>{exercise.name}</strong>
            <span>{describeExercise(exercise)}</span>
            {exercise.execution.kind === "conjugated" && (
              <small>{exercise.execution.steps.map((step) => step.name).join(" → ")}</small>
            )}
          </div>
          <div className={styles.rowActions}>
            {personal ? (
              <>
                <button className={styles.secondaryButton} type="button" onClick={() => startEdit(exercise)}>Editar</button>
                <button className={styles.textButtonDanger} type="button" onClick={() => setExercisePendingDeletion(exercise)}>Excluir</button>
              </>
            ) : <span className={styles.readOnlyTag}>Catálogo</span>}
          </div>
        </article>
        {personal && user && (
          <ExerciseEnrichmentPanel ownerUid={user.uid} exerciseId={exercise.id} />
        )}
      </div>
    );
  }

  function renderExerciseGroups(groups: ExerciseClassificationGroup<Exercise>[], personal: boolean) {
    return groups.map((group) => (
      <section className={styles.classificationGroup} key={group.key} aria-label={group.label}>
        <h3 className={styles.classificationHeading}>{group.label}</h3>
        <div className={styles.exerciseList}>
          {group.exercises.map((exercise) => renderExercise(exercise, personal))}
        </div>
      </section>
    ));
  }

  return (
    <div className={styles.page}>
      <PageHeading
        title="Exercícios"
        description="Cadastre exercícios concretos, classificados pelo músculo ou grupo muscular predominante."
        action={ownerMatches ? (
          <button className={styles.primaryButton} type="button" onClick={startNew}>
            <Icon name="plus" size={18} /> Novo exercício
          </button>
        ) : undefined}
      />

      {error && <InlineNotice tone="error">{error}</InlineNotice>}
      {feedback && <InlineNotice tone="success">{feedback}</InlineNotice>}

      <section className={styles.library} aria-label="Biblioteca de exercícios">
        <label className={styles.search}>
          <Icon name="search" size={20} />
          <span className={styles.visuallyHidden}>Buscar exercícios</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Buscar por nome"
            aria-describedby="exercise-search-help"
          />
        </label>
        <p className={styles.help} id="exercise-search-help">
          {ownerMatches ? "A busca considera seus exercícios e o catálogo público." : "Consulta somente o catálogo público. Entre com a conta proprietária para cadastrar exercícios."}
        </p>

        {draft && (
          <form className={styles.editor} onSubmit={(event) => void handleSave(event)}>
            <div className={styles.editorHeading}>
              <div>
                <h2>{draft.id ? "Editar exercício" : "Novo exercício"}</h2>
                <p>Informe o nome concreto e sua classificação muscular predominante. A execução pode ser simples ou conjugada.</p>
              </div>
              <button className={styles.closeButton} type="button" onClick={() => setDraft(null)} aria-label="Fechar editor">×</button>
            </div>
            <label className={styles.field}>
              <span>Nome do exercício</span>
              <input autoFocus value={draft.name} onChange={(event) => updateDraft({ name: event.currentTarget.value })} placeholder="Ex.: Rosca direta" required />
            </label>

            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Tipo da classificação primária</span>
                <select
                  value={draft.classificationKind}
                  onChange={(event) => updateDraft({ classificationKind: event.currentTarget.value as ExerciseDraft["classificationKind"] })}
                  required
                >
                  <option value="">Selecione o tipo</option>
                  <option value="muscle-group">Grupo muscular</option>
                  <option value="specific-muscle">Músculo individual</option>
                </select>
              </label>
              <label className={styles.field}>
                <span>Classificação primária</span>
                <input
                  value={draft.classificationName}
                  onChange={(event) => updateDraft({ classificationName: event.currentTarget.value })}
                  placeholder="Ex.: Glúteos ou Bíceps braquial"
                  required
                />
              </label>
              <label className={styles.field}>
                <span>Execução</span>
                <select value={draft.execution} onChange={(event) => changeExecution(event.currentTarget.value as "single" | "conjugated")} disabled={exerciseIsReferenced}>
                  <option value="single">Simples</option>
                  <option value="conjugated">Conjugada</option>
                </select>
              </label>
            </div>

            {exerciseIsReferenced && <p className={styles.help}>A estrutura de execução está bloqueada enquanto este exercício estiver vinculado a uma ficha. Os nomes e instruções das etapas podem ser ajustados sem alterar seus identificadores.</p>}

            {draft.execution === "conjugated" && (
              <section className={styles.stepsEditor} aria-labelledby="exercise-steps-title">
                <div className={styles.subheading}>
                  <div>
                    <h3 id="exercise-steps-title">Etapas do conjugado</h3>
                    <p>Defina a sequência de execução. São necessárias pelo menos duas etapas.</p>
                  </div>
                  <button className={styles.secondaryButton} type="button" onClick={addStep} disabled={exerciseIsReferenced}>Adicionar etapa</button>
                </div>
                {draft.steps.map((step, index) => (
                  <div className={styles.stepRow} key={step.id}>
                    <span className={styles.stepNumber}>{index + 1}</span>
                    <div className={styles.stepFields}>
                      <label className={styles.field}>
                        <span>Nome da etapa</span>
                        <input value={step.name} onChange={(event) => updateStep(index, { name: event.currentTarget.value })} placeholder="Ex.: Rosca direta" />
                      </label>
                      <label className={styles.field}>
                        <span>Instrução <small>Opcional</small></span>
                        <input value={step.instruction} onChange={(event) => updateStep(index, { instruction: event.currentTarget.value })} placeholder="Orientação de execução" />
                      </label>
                    </div>
                    <button className={styles.textButtonDanger} type="button" onClick={() => removeStep(index)} disabled={draft.steps.length <= 2 || exerciseIsReferenced} aria-label={"Remover etapa " + (index + 1)}>Remover</button>
                  </div>
                ))}
              </section>
            )}

            <div className={styles.formActions}>
              <button className={styles.secondaryButton} type="button" onClick={() => setDraft(null)} disabled={saving}>Cancelar</button>
              <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Salvando…" : "Salvar exercício"}</button>
            </div>
          </form>
        )}

        {loading ? (
          <p className={styles.stateMessage} role="status">Carregando exercícios…</p>
        ) : (
          <>
            {ownerMatches && (
              <section className={styles.results} aria-labelledby="personal-exercises-title">
                <div className={styles.sectionTitle}>
                  <h2 id="personal-exercises-title">Meus exercícios</h2>
                  <span>{filteredPersonal.length}</span>
                </div>
                {filteredPersonal.length ? (
                  <div className={styles.exerciseList}>{renderExerciseGroups(filteredPersonal, true)}</div>
                ) : (
                  <EmptyState
                    icon="dumbbell"
                    title={search ? "Nenhum resultado" : "Sua biblioteca está vazia"}
                    description={search ? "Nenhum exercício pessoal corresponde à busca." : "Cadastre seu primeiro exercício para começar a montar fichas."}
                  />
                )}
              </section>
            )}

            <section className={styles.results} aria-labelledby="catalog-exercises-title">
              <div className={styles.sectionTitle}>
                <h2 id="catalog-exercises-title">Catálogo público</h2>
                <span>{filteredCatalog.length}</span>
              </div>
              {filteredCatalog.length ? (
                <div className={styles.exerciseList}>{renderExerciseGroups(filteredCatalog, false)}</div>
              ) : (
                <p className={styles.stateMessage}>O catálogo público ainda não contém exercícios.</p>
              )}
            </section>
          </>
        )}
      </section>

      <dialog
        ref={deleteDialogRef}
        className={styles.confirmDialog}
        aria-labelledby="delete-exercise-title"
        aria-describedby="delete-exercise-description"
        onCancel={(event) => {
          event.preventDefault();
          setExercisePendingDeletion(null);
        }}
      >
        {exercisePendingDeletion && (
          <div className={styles.confirmDialogContent}>
            <span className={styles.confirmEyebrow}>CONFIRMAÇÃO</span>
            <h2 id="delete-exercise-title">Excluir exercício?</h2>
            <p id="delete-exercise-description">
              Excluir o exercício <strong>“{exercisePendingDeletion.name}”</strong>? Esta ação não pode ser desfeita.
            </p>
            <div className={styles.confirmActions}>
              <button
                className={styles.secondaryButton}
                type="button"
                autoFocus
                onClick={() => setExercisePendingDeletion(null)}
              >
                Cancelar
              </button>
              <button
                className={styles.confirmDeleteButton}
                type="button"
                onClick={() => {
                  if (!exercisePendingDeletion) return;
                  const exerciseToDelete = exercisePendingDeletion;
                  setExercisePendingDeletion(null);
                  void handleDelete(exerciseToDelete);
                }}
              >
                Excluir
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
