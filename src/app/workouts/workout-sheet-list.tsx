"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { InlineNotice } from "@/components/ui/inline-notice";
import { getConfiguredOwnerUid, useAuth } from "@/features/auth/auth-provider";
import { deleteWorkoutSheet, listPublicWorkoutSheets, listWorkoutSheets } from "@/features/workouts/data/firestore-repository";
import type { PublicWorkoutSheetView, WorkoutSheet, WorkoutSheetId } from "@/features/workouts/domain/model";
import type { OwnerId } from "@/features/exercises/domain/model";
import { sortWorkoutSheetsByName } from "@/features/workouts/domain/model";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import styles from "./workouts.module.css";

function formatPrescription(placement: PublicWorkoutSheetView["circuits"][number]["placements"][number]): string {
  const prescription = placement.prescription;
  if (!prescription) return "Sem prescrição";
  if (prescription.kind === "conjugated") return "Prescrição por etapa";
  const parts: string[] = [];
  if (prescription.sets !== undefined) parts.push(prescription.sets + " séries");
  if (prescription.target?.kind === "repetitions") parts.push(prescription.target.count + " repetições");
  if (prescription.target?.kind === "duration") parts.push(prescription.target.seconds + " s");
  if (prescription.target?.kind === "failure") parts.push("até a falha");
  if (prescription.load?.kind === "fixed") parts.push(prescription.load.kg + " kg");
  if (prescription.load?.kind === "drop-set") parts.push("drop-set · referência " + prescription.load.referenceKg + " kg");
  return parts.length ? parts.join(" · ") : "Prescrição sem parâmetros";
}

function messageFromError(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Não foi possível carregar as fichas. Tente novamente.";
}

export function WorkoutSheetList() {
  const { user, loading: authLoading } = useAuth();
  const ownerUid = getConfiguredOwnerUid();
  const ownerMatches = Boolean(user && ownerUid && user.uid === ownerUid);
  const [sheets, setSheets] = useState<PublicWorkoutSheetView[]>([]);
  const [ownedSheets, setOwnedSheets] = useState<WorkoutSheet[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<PublicWorkoutSheetView | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (pendingDeletion && !dialog.open) dialog.showModal();
    else if (!pendingDeletion && dialog.open) dialog.close();
  }, [pendingDeletion]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return null;
      setLoading(true);
      setError(null);
      const db = getFirebaseFirestore();
      return Promise.all([
        listPublicWorkoutSheets(db),
        ownerMatches && user ? listWorkoutSheets(db, user.uid as OwnerId) : Promise.resolve([] as WorkoutSheet[]),
      ]);
    })
      .then((result) => {
        if (!active || !result) return;
        const [publicSheets, privateSheets] = result;
        setSheets(publicSheets);
        setOwnedSheets(privateSheets);
      })
      .catch((loadError: unknown) => {
        if (active) setError(messageFromError(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [authLoading, ownerMatches, user]);

  const ownedIds = useMemo(() => new Set(ownedSheets.map((sheet) => sheet.id)), [ownedSheets]);
  const filteredSheets = useMemo(() => sortWorkoutSheetsByName(sheets.filter((sheet) =>
    sheet.name.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"))
  )), [sheets, search]);

  async function handleDelete(sheet: PublicWorkoutSheetView) {
    if (!user || !ownerMatches) return;
    setDeletingId(sheet.id);
    setError(null);
    setFeedback(null);
    try {
      await deleteWorkoutSheet(getFirebaseFirestore(), user.uid as OwnerId, sheet.id);
      setSheets((current) => current.filter((item) => item.id !== sheet.id));
      setOwnedSheets((current) => current.filter((item) => item.id !== sheet.id));
      setFeedback("Ficha excluída.");
    } catch (deleteError: unknown) {
      setError(messageFromError(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className={styles.page}>
      <PageHeading
        title="Fichas"
        description="Consulte fichas públicas e organize suas próprias sequências de exercícios."
        action={ownerMatches ? (
          <Link className={styles.createButton} href="/workouts/new">
            <Icon name="plus" size={18} /> Nova ficha
          </Link>
        ) : undefined}
      />

      {error && <InlineNotice tone="error">{error}</InlineNotice>}
      {feedback && <InlineNotice tone="success">{feedback}</InlineNotice>}

      <label className={styles.search}>
        <Icon name="search" size={19} />
        <span className={styles.visuallyHidden}>Buscar fichas</span>
        <input value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Buscar ficha pelo nome" />
      </label>

      {loading ? (
        <p className={styles.stateMessage} role="status">Carregando fichas…</p>
      ) : filteredSheets.length === 0 ? (
        <EmptyState
          icon="layers"
          title={search ? "Nenhuma ficha encontrada" : "Nenhuma ficha publicada"}
          description={search ? "Não há fichas com esse nome." : ownerMatches ? "Cadastre sua primeira ficha para organizar circuitos e prescrições." : "As fichas públicas disponíveis aparecerão aqui."}
          actionLabel={ownerMatches && !search ? "Criar primeira ficha" : undefined}
          actionHref={ownerMatches && !search ? "/workouts/new" : undefined}
        />
      ) : (
        <section className={styles.sheetList} aria-label="Fichas disponíveis">
          {filteredSheets.map((sheet) => {
            const isOwned = ownedIds.has(sheet.id as WorkoutSheetId);
            const placementCount = sheet.circuits.reduce((count, circuit) => count + circuit.placements.length, 0);
            return (
              <article className={styles.sheetCard} key={sheet.id}>
                <div className={styles.sheetHeading}>
                  <div>
                    <h2>{sheet.name}</h2>
                    <p>{sheet.circuits.length} {sheet.circuits.length === 1 ? "circuito" : "circuitos"} · {placementCount} {placementCount === 1 ? "exercício" : "exercícios"}</p>
                  </div>
                  {isOwned && <span className={styles.ownedTag}>Minha ficha</span>}
                </div>
                <div className={styles.circuitList}>
                  {sheet.circuits.map((circuit, index) => (
                    <section className={styles.circuitSummary} key={circuit.id}>
                      <h3>{circuit.name?.trim() || "Circuito " + (index + 1)}</h3>
                      {circuit.placements.length ? (
                        <ol>
                          {circuit.placements.map((placement) => (
                            <li key={placement.id}>
                              <span>{placement.exercise.name}</span>
                              <small>{formatPrescription(placement)}</small>
                            </li>
                          ))}
                        </ol>
                      ) : <p>Sem exercícios adicionados.</p>}
                    </section>
                  ))}
                </div>
                {isOwned && (
                  <div className={styles.cardActions}>
                    <Link className={styles.secondaryButton} href={"/workouts/" + sheet.id + "/edit"}>Editar ficha</Link>
                    <button className={styles.deleteButton} type="button" onClick={() => setPendingDeletion(sheet)} disabled={deletingId === sheet.id}>
                      {deletingId === sheet.id ? "Excluindo…" : "Excluir"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
      {!ownerMatches && !loading && (
        <p className={styles.publicNote}>A consulta é pública. Para cadastrar ou editar fichas, entre com a conta proprietária.</p>
      )}

      <dialog
        ref={deleteDialogRef}
        className={styles.confirmDialog}
        aria-labelledby="delete-sheet-title"
        aria-describedby="delete-sheet-description"
        onCancel={(event) => {
          event.preventDefault();
          setPendingDeletion(null);
        }}
      >
        {pendingDeletion && (
          <div className={styles.confirmDialogContent}>
            <span className={styles.confirmEyebrow}>CONFIRMAÇÃO</span>
            <h2 id="delete-sheet-title">Excluir ficha?</h2>
            <p id="delete-sheet-description">
              Excluir a ficha <strong>“{pendingDeletion.name}”</strong>? Esta ação também removerá sua projeção pública e não pode ser desfeita.
            </p>
            <div className={styles.confirmActions}>
              <button
                className={styles.secondaryButton}
                type="button"
                autoFocus
                onClick={() => setPendingDeletion(null)}
              >
                Cancelar
              </button>
              <button
                className={styles.confirmDeleteButton}
                type="button"
                onClick={() => {
                  if (!pendingDeletion) return;
                  const sheetToDelete = pendingDeletion;
                  setPendingDeletion(null);
                  void handleDelete(sheetToDelete);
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
