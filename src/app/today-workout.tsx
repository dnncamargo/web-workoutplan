"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import Link from "next/link";
import { useAuth, getConfiguredOwnerUid } from "@/features/auth/auth-provider";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import { listExercises } from "@/features/exercises/data/firestore-repository";
import { getWorkoutSheet, listWorkoutSheets } from "@/features/workouts/data/firestore-repository";
import { createWorkoutSnapshot, type WorkoutSheet } from "@/features/workouts/domain/model";
import { completeActiveWorkoutManually, getActiveOccurrence, reconcileActiveWorkout, selectWorkoutOccurrence, setOccurrenceExerciseMarker } from "@/features/occurrences/data/firestore-repository";
import { type TrainingOccurrence, type OccurrenceId } from "@/features/occurrences/domain/model";
import { getLocalCivilDate } from "@/features/occurrences/domain/local-date";
import { ActiveWorkoutView } from "@/components/workout/active-workout-view";
import { snapshotToPresentation } from "@/components/workout/workout-presentation";
import { PageHeading } from "@/components/layout/page-heading";
import { InlineNotice } from "@/components/ui/inline-notice";
import type { OwnerId } from "@/features/exercises/domain/model";
import styles from "./home.module.css";

export function TodayWorkout() {
  const { user, loading: authLoading, error: authError } = useAuth();
  const ownerUid = getConfiguredOwnerUid();
  const isOwner = Boolean(user && ownerUid && user.uid === ownerUid);
  const [sheets, setSheets] = useState<WorkoutSheet[]>([]);
  const [active, setActive] = useState<TrainingOccurrence | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<"focus" | "board">("focus");
  const [circuitId, setCircuitId] = useState("");
  const [replacementId, setReplacementId] = useState<string | null>(null);
  const [choosingSheet, setChoosingSheet] = useState(false);
  const operationLock = useRef(false);
  const focusActiveTitleRef = useRef(false);
  const replacementDialogRef = useRef<HTMLDialogElement>(null);
  const replacementTriggerRef = useRef<HTMLElement | null>(null);
  const activeTitleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const dialog = replacementDialogRef.current;
    if (!dialog) return;
    if (replacementId && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLButtonElement>("[data-replacement-cancel]")?.focus();
    } else if (!replacementId && dialog.open) {
      dialog.close();
    }
  }, [replacementId]);
  useEffect(() => {
    document.documentElement.dataset.workoutActive = active && !choosingSheet ? "true" : "false";
    return () => { document.documentElement.dataset.workoutActive = "false"; };
  }, [active, choosingSheet]);
  useEffect(() => {
    if (!focusActiveTitleRef.current || !active || choosingSheet) return;
    activeTitleRef.current?.focus();
    focusActiveTitleRef.current = false;
  }, [active, choosingSheet]);
  const reload = useCallback(async (force = false) => {
    if (operationLock.current && !force) return;
    if (!user || !ownerUid || user.uid !== ownerUid) { setLoading(false); return; }
    try {
      setError(null);
      const db = getFirebaseFirestore();
      const ownerId = user.uid as OwnerId;
      const today = getLocalCivilDate();
      await reconcileActiveWorkout(db, ownerId, today);
      const [nextActive, nextSheets] = await Promise.all([getActiveOccurrence(db, ownerId), listWorkoutSheets(db, ownerId)]);
      setActive(nextActive); setSheets(nextSheets);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível carregar seus treinos."); }
    finally { setLoading(false); }
  }, [user, ownerUid]);
  useEffect(() => { const task = window.setTimeout(() => void reload(), 0); return () => window.clearTimeout(task); }, [reload]);
  useEffect(() => {
    const resume = () => { if (document.visibilityState === "visible") void reload(); };
    document.addEventListener("visibilitychange", resume); window.addEventListener("focus", resume);
    return () => { document.removeEventListener("visibilitychange", resume); window.removeEventListener("focus", resume); };
  }, [reload]);
  const circuits = useMemo(() => active ? snapshotToPresentation(active.snapshot, active).circuits : [], [active]);
  const total = circuits.reduce((count, circuit) => count + circuit.exercises.length, 0);
  const completed = active ? Object.values(active.exerciseMarkers).filter((marker) => marker === "completed").length : 0;
  async function start(sheetId: string, confirmReplacement = false) {
    if (!user || !ownerUid || user.uid !== ownerUid || operationLock.current) return;
    if (!confirmReplacement && document.activeElement instanceof HTMLElement) {
      replacementTriggerRef.current = document.activeElement;
    }
    operationLock.current = true;
    setBusy(true); setError(null); setNotice(null);
    try {
      const db = getFirebaseFirestore(); const ownerId = user.uid as OwnerId;
      const sheet = await getWorkoutSheet(db, ownerId, sheetId);
      if (!sheet) throw new Error("Esta ficha não está mais disponível.");
      const exercises = await listExercises(db, ownerId);
      const result = await selectWorkoutOccurrence(db, {
        ownerId, workoutSheetId: sheet.id, occurrenceId: crypto.randomUUID() as OccurrenceId,
        selectedOn: getLocalCivilDate(), selectedAt: new Date().toISOString() as never,
        snapshot: createWorkoutSnapshot(sheet, exercises), ...(confirmReplacement ? { confirmReplacement: true } : {}),
      });
      if (result.kind === "confirmation-required") { setReplacementId(sheetId); return; }
      if (confirmReplacement) focusActiveTitleRef.current = true;
      setActive(result.active); setCircuitId(result.active.snapshot.circuits[0]?.circuitId ?? ""); setReplacementId(null);
      setChoosingSheet(false);
      if (result.kind === "reused") setNotice("Treino em andamento reaberto.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível iniciar o treino."); }
    finally { operationLock.current = false; setBusy(false); }
  }
  async function mark(placementId: string, marker: "completed" | "partial" | null) {
    if (!user || !ownerUid || !active || operationLock.current) return;
    operationLock.current = true;
    setBusy(true); setError(null);
    try { setActive(await setOccurrenceExerciseMarker(getFirebaseFirestore(), user.uid as OwnerId, active.id, placementId as never, marker ?? undefined)); }
    catch (cause) {
      const message = cause instanceof Error ? cause.message : "Não foi possível salvar a marcação.";
      await reload(true);
      setError(message);
    }
    finally { operationLock.current = false; setBusy(false); }
  }
  async function finish() {
    if (!user || !ownerUid || operationLock.current) return;
    operationLock.current = true;
    setBusy(true); setError(null);
    try { await completeActiveWorkoutManually(getFirebaseFirestore(), user.uid as OwnerId, getLocalCivilDate()); setActive(null); setNotice("Treino finalizado e salvo no histórico."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível finalizar o treino."); }
    finally { operationLock.current = false; setBusy(false); }
  }
  function handleReplacementClose() {
    setReplacementId(null);
    if (replacementTriggerRef.current?.isConnected) replacementTriggerRef.current.focus();
  }
  function handleReplacementCancel(event: SyntheticEvent<HTMLDialogElement>) {
    if (busy) event.preventDefault();
  }
  if (authLoading || loading) return <p role="status">Carregando seus treinos…</p>;
  if (authError) return <InlineNotice tone="error">{authError}</InlineNotice>;
  if (!user) return <div className={styles.page}><PageHeading title="Hoje" description="Entre com sua conta para acessar suas fichas pessoais e iniciar um treino." /><Link href="/login?next=%2F">Entrar com Google</Link></div>;
  if (!ownerUid || !isOwner) return <div className={styles.page}><PageHeading title="Hoje" description="A área de treinos é privada ao proprietário autenticado." /><p>As fichas públicas podem ser consultadas em <Link href="/workouts">Fichas</Link>.</p></div>;
  if (active && !choosingSheet) return <div className={styles.activePage}>
    <ActiveWorkoutView workoutName={active.snapshot.workoutName} circuits={circuits} activeCircuitId={circuitId || circuits[0]?.id || ""} progress={{ completed, total }} viewMode={mode} onCircuitChange={setCircuitId} onViewModeChange={setMode} onMarkerChange={(id, marker) => void mark(id, marker)} onFinish={() => void finish()} onChangeWorkout={() => setChoosingSheet(true)} feedback={error ? { tone: "error", message: error } : notice ? { tone: "success", message: notice } : null} busy={busy} titleRef={activeTitleRef} />
  </div>;
  return <div className={styles.page}>
    <PageHeading title="Hoje" description="Escolha uma ficha pessoal para começar seu treino." />
    {error && <InlineNotice tone="error">{error}</InlineNotice>}{notice && <InlineNotice tone="success">{notice}</InlineNotice>}
    {active && choosingSheet && <><p>Treino ativo: <strong>{active.snapshot.workoutName}</strong>. Escolha outra ficha para solicitar a substituição, ou retome o treino.</p><button type="button" onClick={() => setChoosingSheet(false)}>Retomar treino</button></>}
    <section className={styles.section} aria-labelledby="available-workouts-title"><div className={styles.sectionHeading}><h2 id="available-workouts-title">Suas fichas</h2></div>
      {sheets.length ? <div className={styles.sheetGrid}>{sheets.map((sheet) => { const count = sheet.circuits.reduce((sum, circuit) => sum + circuit.placements.length, 0); return <article className={styles.sheetCard} key={sheet.id}><h3>{sheet.name}</h3><p>{sheet.circuits.length} circuitos · {count} exercícios</p><button type="button" disabled={busy} onClick={() => void start(sheet.id)}>Iniciar treino</button></article>; })}</div> : <p>Nenhuma ficha pessoal disponível. Crie uma ficha em Fichas para começar.</p>}
    </section>
    <dialog ref={replacementDialogRef} className={styles.dialog} aria-labelledby="replace-title" aria-describedby="replace-description" aria-busy={busy} onCancel={handleReplacementCancel} onClose={handleReplacementClose}>
      <h2 id="replace-title">Substituir treino em andamento?</h2>
      <p id="replace-description">A ocorrência atual será substituída e não aparecerá no histórico.</p>
      {error && <InlineNotice tone="error">{error}</InlineNotice>}
      <button data-replacement-cancel type="button" disabled={busy} onClick={() => replacementDialogRef.current?.close()}>Cancelar</button>
      <button type="button" disabled={busy || !replacementId} onClick={() => replacementId && void start(replacementId, true)}>{busy ? "Substituindo…" : "Confirmar substituição"}</button>
    </dialog>
  </div>;
}
