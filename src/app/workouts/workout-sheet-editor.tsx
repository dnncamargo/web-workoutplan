"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeading } from "@/components/layout/page-heading";
import { Icon } from "@/components/ui/icon";
import { InlineNotice } from "@/components/ui/inline-notice";
import { getConfiguredOwnerUid, useAuth } from "@/features/auth/auth-provider";
import { listExercises } from "@/features/exercises/data/firestore-repository";
import { groupExercisesByPrimaryClassification, type Exercise, type ExerciseId, type OwnerId } from "@/features/exercises/domain/model";
import {
  getWorkoutSheet,
  saveWorkoutSheet,
} from "@/features/workouts/data/firestore-repository";
import type {
  Circuit,
  CircuitId,
  ExercisePlacement,
  ExercisePrescription,
  ExecutionTarget,
  LoadPrescription,
  PlacementId,
  SingleExercisePrescription,
  WorkoutSheet,
  WorkoutSheetId,
} from "@/features/workouts/domain/model";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import styles from "./workout-sheet-editor.module.css";

type PrescriptionFieldsDraft = {
  sets: string;
  loadKind: "none" | "fixed" | "drop-set";
  loadKg: string;
  targetKind: "none" | "repetitions" | "failure" | "duration";
  targetValue: string;
};
type PlacementDraft = {
  id: PlacementId;
  exerciseId: ExerciseId;
  single: PrescriptionFieldsDraft;
  steps: Record<string, PrescriptionFieldsDraft>;
};
type CircuitDraft = { id: CircuitId; name: string; placements: PlacementDraft[] };

function newId<Kind extends string>(): string & { readonly __brand: Kind } {
  return crypto.randomUUID() as string & { readonly __brand: Kind };
}

function emptyFields(): PrescriptionFieldsDraft {
  return { sets: "", loadKind: "none", loadKg: "", targetKind: "none", targetValue: "" };
}

function fieldsFromValues(values?: {
  sets?: number;
  load?: LoadPrescription;
  target?: ExecutionTarget;
}): PrescriptionFieldsDraft {
  return {
    sets: values?.sets === undefined ? "" : String(values.sets),
    loadKind: values?.load?.kind ?? "none",
    loadKg: values?.load
      ? String(values.load.kind === "fixed" ? values.load.kg : values.load.referenceKg)
      : "",
    targetKind: values?.target?.kind ?? "none",
    targetValue: values?.target
      ? values.target.kind === "repetitions" ? String(values.target.count)
        : values.target.kind === "duration" ? String(values.target.seconds) : ""
      : "",
  };
}

function createPlacementDraft(exercise: Exercise): PlacementDraft {
  const steps: Record<string, PrescriptionFieldsDraft> = {};
  if (exercise.execution.kind === "conjugated") {
    for (const step of exercise.execution.steps) steps[step.id] = emptyFields();
  }
  return {
    id: newId<"PlacementId">(),
    exerciseId: exercise.id,
    single: emptyFields(),
    steps,
  };
}

function placementDraftFromModel(placement: ExercisePlacement, exercise?: Exercise): PlacementDraft {
  const single = placement.prescription?.kind === "single"
    ? fieldsFromValues(placement.prescription)
    : emptyFields();
  const stepValues: Record<string, PrescriptionFieldsDraft> = {};
  if (exercise?.execution.kind === "conjugated") {
    for (const step of exercise.execution.steps) {
      const values = placement.prescription?.kind === "conjugated"
        ? placement.prescription.steps.find((item) => item.stepId === step.id)
        : undefined;
      stepValues[step.id] = fieldsFromValues(values);
    }
  }
  return { id: placement.id, exerciseId: placement.exerciseId, single, steps: stepValues };
}

function circuitDraftFromModel(circuit: Circuit, exercises: readonly Exercise[]): CircuitDraft {
  return {
    id: circuit.id,
    name: circuit.name ?? "",
    placements: circuit.placements.map((placement) =>
      placementDraftFromModel(placement, exercises.find((item) => item.id === placement.exerciseId))
    ),
  };
}

function getFriendlyError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Não foi possível carregar ou salvar a ficha. Tente novamente.";
}

function fieldsToValues(
  fields: PrescriptionFieldsDraft,
  path: string,
  errors: string[],
): { sets?: number; load?: LoadPrescription; target?: ExecutionTarget } {
  const values: { sets?: number; load?: LoadPrescription; target?: ExecutionTarget } = {};
  if (fields.sets.trim()) {
    const sets = Number(fields.sets);
    if (!Number.isInteger(sets) || sets <= 0) errors.push(path + ": séries deve ser um inteiro positivo.");
    else values.sets = sets;
  }
  if (fields.loadKind !== "none") {
    const kg = Number(fields.loadKg);
    if (!Number.isFinite(kg) || kg <= 0) {
      errors.push(path + ": informe uma carga em kg maior que zero.");
    } else if (fields.loadKind === "fixed") {
      values.load = { kind: "fixed", kg };
    } else {
      values.load = { kind: "drop-set", referenceKg: kg, techniqueMarker: "drop-set" };
    }
  }
  if (fields.targetKind === "failure") {
    values.target = { kind: "failure" };
  } else if (fields.targetKind === "repetitions" || fields.targetKind === "duration") {
    const targetValue = Number(fields.targetValue);
    if (!Number.isInteger(targetValue) || targetValue <= 0) {
      errors.push(path + ": a meta deve ser um inteiro positivo.");
    } else if (fields.targetKind === "repetitions") {
      values.target = { kind: "repetitions", count: targetValue };
    } else {
      values.target = { kind: "duration", seconds: targetValue };
    }
  }
  return values;
}

function valuesArePresent(values: { sets?: number; load?: LoadPrescription; target?: ExecutionTarget }): boolean {
  return values.sets !== undefined || values.load !== undefined || values.target !== undefined;
}

function serializePlacement(
  placement: PlacementDraft,
  exercise: Exercise,
  circuitIndex: number,
  placementIndex: number,
  errors: string[],
): ExercisePlacement {
  const idPath = "Circuito " + (circuitIndex + 1) + ", exercício " + (placementIndex + 1);
  if (exercise.execution.kind === "single") {
    const values = fieldsToValues(placement.single, idPath, errors);
    const prescription: SingleExercisePrescription | undefined = valuesArePresent(values)
      ? { kind: "single", ...values }
      : undefined;
    return {
      id: placement.id,
      exerciseId: placement.exerciseId,
      ...(prescription ? { prescription } : {}),
    };
  }

  const steps = exercise.execution.steps.map((step, stepIndex) => {
    const values = fieldsToValues(
      placement.steps[step.id] ?? emptyFields(),
      idPath + ", etapa " + (stepIndex + 1),
      errors,
    );
    return { stepId: step.id, ...values };
  });
  const hasPrescription = steps.some((step) => valuesArePresent(step));
  const prescription: ExercisePrescription | undefined = hasPrescription
    ? { kind: "conjugated", steps }
    : undefined;
  return {
    id: placement.id,
    exerciseId: placement.exerciseId,
    ...(prescription ? { prescription } : {}),
  };
}

type PrescriptionFieldsProps = {
  label: string;
  value: PrescriptionFieldsDraft;
  onChange: (patch: Partial<PrescriptionFieldsDraft>) => void;
};
function PrescriptionFields({ label, value, onChange }: PrescriptionFieldsProps) {
  const targetLabel = value.targetKind === "duration" ? "Segundos" : "Repetições";
  return (
    <div className={styles.prescriptionFields}>
      <div className={styles.prescriptionHeading}>{label}</div>
      <div className={styles.prescriptionGrid}>
        <label className={styles.field}>
          <span>Séries</span>
          <input type="number" min="1" step="1" inputMode="numeric" value={value.sets} onChange={(event) => onChange({ sets: event.currentTarget.value })} placeholder="—" />
        </label>
        <label className={styles.field}>
          <span>Carga</span>
          <select value={value.loadKind} onChange={(event) => onChange({ loadKind: event.currentTarget.value as PrescriptionFieldsDraft["loadKind"], loadKg: event.currentTarget.value === "none" ? "" : value.loadKg })}>
            <option value="none">Sem carga</option>
            <option value="fixed">Fixa</option>
            <option value="drop-set">Drop-set</option>
          </select>
        </label>
        {value.loadKind !== "none" && (
          <label className={styles.field}>
            <span>{value.loadKind === "fixed" ? "Carga (kg)" : "Carga de referência (kg)"}</span>
            <input type="number" min="0.01" step="any" inputMode="decimal" value={value.loadKg} onChange={(event) => onChange({ loadKg: event.currentTarget.value })} placeholder="Ex.: 10" />
          </label>
        )}
        <label className={styles.field}>
          <span>Meta</span>
          <select value={value.targetKind} onChange={(event) => onChange({ targetKind: event.currentTarget.value as PrescriptionFieldsDraft["targetKind"], targetValue: event.currentTarget.value === "none" || event.currentTarget.value === "failure" ? "" : value.targetValue })}>
            <option value="none">Sem meta</option>
            <option value="repetitions">Repetições</option>
            <option value="duration">Duração</option>
            <option value="failure">Até a falha</option>
          </select>
        </label>
        {(value.targetKind === "repetitions" || value.targetKind === "duration") && (
          <label className={styles.field}>
            <span>{targetLabel}</span>
            <input type="number" min="1" step="1" inputMode="numeric" value={value.targetValue} onChange={(event) => onChange({ targetValue: event.currentTarget.value })} placeholder={value.targetKind === "duration" ? "Ex.: 30" : "Ex.: 12"} />
          </label>
        )}
      </div>
    </div>
  );
}

export function WorkoutSheetEditor({ sheetId = null }: { sheetId?: string | null }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const ownerUid = getConfiguredOwnerUid();
  const ownerMatches = Boolean(user && ownerUid && user.uid === ownerUid);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sheetName, setSheetName] = useState("");
  const [circuits, setCircuits] = useState<CircuitDraft[]>([]);
  const [addSelections, setAddSelections] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!ownerMatches || !user) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return null;
      setLoading(true);
      setReady(false);
      setError(null);
      const db = getFirebaseFirestore();
      return Promise.all([
        listExercises(db, user.uid as OwnerId),
        sheetId ? getWorkoutSheet(db, user.uid as OwnerId, sheetId) : Promise.resolve(null),
      ]);
    })
      .then((result) => {
        if (!active || !result) return;
        const [exerciseList, sheet] = result;
        setExercises(exerciseList);
        if (sheetId && !sheet) {
          setError("A ficha solicitada não foi encontrada.");
          setCircuits([]);
          return;
        }
        if (sheet) {
          setSheetName(sheet.name);
          setCircuits(sheet.circuits.map((circuit) => circuitDraftFromModel(circuit, exerciseList)));
        } else {
          setCircuits([{ id: newId<"CircuitId">(), name: "", placements: [] }]);
        }
        setReady(true);
      })
      .catch((loadError: unknown) => {
        if (active) setError(getFriendlyError(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [authLoading, ownerMatches, user, sheetId]);

  function updateCircuit(circuitId: string, patch: Partial<CircuitDraft>) {
    setCircuits((current) => current.map((circuit) => circuit.id === circuitId ? { ...circuit, ...patch } : circuit));
  }

  function updatePlacement(circuitId: string, placementId: string, updater: (placement: PlacementDraft) => PlacementDraft) {
    setCircuits((current) => current.map((circuit) => circuit.id === circuitId
      ? { ...circuit, placements: circuit.placements.map((placement) => placement.id === placementId ? updater(placement) : placement) }
      : circuit
    ));
  }

  function addCircuit() {
    setCircuits((current) => [...current, { id: newId<"CircuitId">(), name: "", placements: [] }]);
  }

  function removeCircuit(circuitId: string) {
    setCircuits((current) => current.filter((circuit) => circuit.id !== circuitId));
  }

  function moveCircuit(index: number, offset: -1 | 1) {
    setCircuits((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function addPlacement(circuit: CircuitDraft) {
    const selectedId = addSelections[circuit.id];
    const exercise = exercises.find((item) => item.id === selectedId);
    if (!exercise) return;
    updateCircuit(circuit.id, { placements: [...circuit.placements, createPlacementDraft(exercise)] });
    setAddSelections((current) => ({ ...current, [circuit.id]: "" }));
  }

  function movePlacement(circuit: CircuitDraft, index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= circuit.placements.length) return;
    const next = [...circuit.placements];
    [next[index], next[target]] = [next[target], next[index]];
    updateCircuit(circuit.id, { placements: next });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !ownerMatches) return;
    setError(null);
    const validationErrors: string[] = [];
    const normalizedName = sheetName.trim();
    if (!normalizedName) validationErrors.push("Informe o nome da ficha.");
    const nextCircuits: Circuit[] = circuits.map((circuit, circuitIndex) => ({
      id: circuit.id,
      ...(circuit.name.trim() ? { name: circuit.name.trim() } : {}),
      placements: circuit.placements.map((placement, placementIndex) => {
        const exercise = exercises.find((item) => item.id === placement.exerciseId);
        if (!exercise) {
          validationErrors.push("Circuito " + (circuitIndex + 1) + ": selecione um exercício cadastrado.");
          return { id: placement.id, exerciseId: placement.exerciseId };
        }
        return serializePlacement(placement, exercise, circuitIndex, placementIndex, validationErrors);
      }),
    }));
    if (validationErrors.length) {
      setError(validationErrors[0]);
      return;
    }

    setSaving(true);
    try {
      const sheet: WorkoutSheet = {
        id: (sheetId ?? newId<"WorkoutSheetId">()) as WorkoutSheetId,
        ownerId: user.uid as OwnerId,
        name: normalizedName,
        circuits: nextCircuits,
      };
      await saveWorkoutSheet(getFirebaseFirestore(), user.uid as OwnerId, sheet);
      router.push("/workouts");
      router.refresh();
    } catch (saveError: unknown) {
      setError(getFriendlyError(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || (ownerMatches && loading)) {
    return <div className={styles.page}><p className={styles.stateMessage} role="status">Carregando ficha e exercícios…</p></div>;
  }
  if (!ownerMatches) {
    return (
      <div className={styles.page}>
        <PageHeading title={sheetId ? "Editar ficha" : "Nova ficha"} description="Organize circuitos, exercícios e prescrições." />
        <InlineNotice tone="error">A edição de fichas está disponível somente para a conta proprietária.</InlineNotice>
        <Link href="/workouts" className={styles.secondaryButton}>Voltar às fichas</Link>
      </div>
    );
  }
  if (!ready) {
    return (
      <div className={styles.page}>
        <PageHeading title={sheetId ? "Editar ficha" : "Nova ficha"} description="Organize circuitos, exercícios e prescrições." />
        {error && <InlineNotice tone="error">{error}</InlineNotice>}
        <Link href="/workouts" className={styles.secondaryButton}>Voltar às fichas</Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeading
        title={sheetId ? "Editar ficha" : "Nova ficha"}
        description="Organize circuitos, ordem dos exercícios e prescrições de execução."
      />
      {error && <InlineNotice tone="error">{error}</InlineNotice>}
      {!ownerMatches ? (
        <p className={styles.stateMessage}>Entre com a conta proprietária para editar fichas.</p>
      ) : sheetId && error === "A ficha solicitada não foi encontrada." ? (
        <Link href="/workouts" className={styles.secondaryButton}>Voltar às fichas</Link>
      ) : (
        <form className={styles.form} onSubmit={(event) => void handleSave(event)}>
          <section className={styles.panel} aria-labelledby="sheet-identification-title">
            <div className={styles.sectionHeading}>
              <div>
                <h2 id="sheet-identification-title">Identificação</h2>
                <p>Escolha um nome para reconhecer esta ficha.</p>
              </div>
              <span className={styles.step}>01</span>
            </div>
            <label className={styles.field}>
              <span>Nome da ficha</span>
              <input value={sheetName} onChange={(event) => setSheetName(event.currentTarget.value)} placeholder="Ex.: Treino de força" required />
            </label>
          </section>

          <section className={styles.panel} aria-labelledby="circuits-title">
            <div className={styles.sectionHeading}>
              <div>
                <h2 id="circuits-title">Circuitos</h2>
                <p>Os circuitos e exercícios podem ser reordenados. A prescrição pertence a cada posição.</p>
              </div>
              <button className={styles.secondaryButton} type="button" onClick={addCircuit}><Icon name="plus" size={16} /> Adicionar circuito</button>
            </div>

            {circuits.length === 0 && <p className={styles.stateMessage}>Adicione um circuito para começar a organizar a ficha.</p>}
            {circuits.map((circuit, circuitIndex) => (
              <fieldset className={styles.circuit} key={circuit.id}>
                <legend>Circuito {circuitIndex + 1}</legend>
                <div className={styles.circuitHeading}>
                  <label className={styles.field}>
                    <span>Nome do circuito <small>Opcional</small></span>
                    <input value={circuit.name} onChange={(event) => updateCircuit(circuit.id, { name: event.currentTarget.value })} placeholder={"Circuito " + (circuitIndex + 1)} />
                  </label>
                  <div className={styles.iconActions}>
                    <button className={styles.iconButton} type="button" onClick={() => moveCircuit(circuitIndex, -1)} disabled={circuitIndex === 0} aria-label="Mover circuito para cima">↑</button>
                    <button className={styles.iconButton} type="button" onClick={() => moveCircuit(circuitIndex, 1)} disabled={circuitIndex === circuits.length - 1} aria-label="Mover circuito para baixo">↓</button>
                    <button className={styles.removeButton} type="button" onClick={() => removeCircuit(circuit.id)}>Remover circuito</button>
                  </div>
                </div>

                {circuit.placements.length === 0 ? (
                  <p className={styles.emptyCircuit}>Nenhum exercício neste circuito.</p>
                ) : (
                  <div className={styles.placements}>
                    {circuit.placements.map((placement, placementIndex) => {
                      const exercise = exercises.find((item) => item.id === placement.exerciseId);
                      if (!exercise) return null;
                      return (
                        <article className={styles.placement} key={placement.id}>
                          <div className={styles.placementHeading}>
                            <div>
                              <span className={styles.placementNumber}>{placementIndex + 1}</span>
                              <strong>{exercise.name}</strong>
                              <small>{exercise.execution.kind === "conjugated" ? "Conjugado" : "Simples"}</small>
                            </div>
                            <div className={styles.iconActions}>
                              <button className={styles.iconButton} type="button" onClick={() => movePlacement(circuit, placementIndex, -1)} disabled={placementIndex === 0} aria-label={"Mover " + exercise.name + " para cima"}>↑</button>
                              <button className={styles.iconButton} type="button" onClick={() => movePlacement(circuit, placementIndex, 1)} disabled={placementIndex === circuit.placements.length - 1} aria-label={"Mover " + exercise.name + " para baixo"}>↓</button>
                              <button className={styles.removeButton} type="button" onClick={() => updateCircuit(circuit.id, { placements: circuit.placements.filter((item) => item.id !== placement.id) })}>Remover</button>
                            </div>
                          </div>
                          {exercise.execution.kind === "single" ? (
                            <PrescriptionFields
                              label="Prescrição"
                              value={placement.single}
                              onChange={(patch) => updatePlacement(circuit.id, placement.id, (item) => ({ ...item, single: { ...item.single, ...patch } }))}
                            />
                          ) : (
                            <div className={styles.stepPrescriptions}>
                              <p>Prescrição por etapa</p>
                              {exercise.execution.steps.map((step, stepIndex) => (
                                <PrescriptionFields
                                  key={step.id}
                                  label={(stepIndex + 1) + ". " + step.name}
                                  value={placement.steps[step.id] ?? emptyFields()}
                                  onChange={(patch) => updatePlacement(circuit.id, placement.id, (item) => ({
                                    ...item,
                                    steps: { ...item.steps, [step.id]: { ...(item.steps[step.id] ?? emptyFields()), ...patch } },
                                  }))}
                                />
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className={styles.addExercise}>
                  <label className={styles.field}>
                    <span>Adicionar exercício</span>
                    <select value={addSelections[circuit.id] ?? ""} onChange={(event) => {
                      const selectedExerciseId = event.currentTarget.value;
                      setAddSelections((current) => ({ ...current, [circuit.id]: selectedExerciseId }));
                    }}>
                      <option value="">Selecione um exercício</option>
                      {groupExercisesByPrimaryClassification(exercises).map((group) => (
                        <optgroup key={group.key} label={group.label}>
                          {group.exercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <button className={styles.secondaryButton} type="button" onClick={() => addPlacement(circuit)} disabled={!addSelections[circuit.id]}><Icon name="plus" size={16} /> Adicionar</button>
                </div>
              </fieldset>
            ))}
            {exercises.length === 0 && (
              <div className={styles.noExercises}>
                <p>Cadastre seus exercícios antes de montar a ficha.</p>
                <Link href="/exercises">Abrir biblioteca de exercícios</Link>
              </div>
            )}
          </section>

          <div className={styles.actions}>
            <Link className={styles.cancelButton} href="/workouts">Cancelar</Link>
            <button className={styles.saveButton} type="submit" disabled={saving || !sheetName.trim()}>
              {saving ? "Salvando…" : "Salvar ficha"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
