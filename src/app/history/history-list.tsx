"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth, getConfiguredOwnerUid } from "@/features/auth/auth-provider";
import { getFirebaseFirestore } from "@/lib/firebase/client";
import { listCompletedOccurrences, setOccurrenceExerciseMarker } from "@/features/occurrences/data/firestore-repository";
import type { HistoricalRecord } from "@/features/occurrences/domain/model";
import { groupOccurrencesBySelectedOn } from "@/features/occurrences/domain/history";
import type { OwnerId } from "@/features/exercises/domain/model";
import { occurrenceToHistoryPresentation } from "@/components/workout/workout-presentation";
import { HistorySnapshot } from "@/components/workout/history-snapshot";
import { PageHeading } from "@/components/layout/page-heading";
import { InlineNotice } from "@/components/ui/inline-notice";
import styles from "./history.module.css";

function monthKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; }
function moveMonth(value: string, offset: number): string {
  const [year, month] = value.split("-").map(Number);
  return monthKey(new Date(year, month - 1 + offset, 1));
}

export function HistoryList() {
  const { user, loading: authLoading } = useAuth();
  const ownerUid = getConfiguredOwnerUid();
  const authorized = Boolean(user && ownerUid && user.uid === ownerUid);
  const [records, setRecords] = useState<HistoricalRecord[]>([]);
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingOccurrences, setPendingOccurrences] = useState<Set<string>>(() => new Set());
  const pendingOccurrenceLocks = useRef(new Set<string>());
  const grouped = useMemo(() => groupOccurrencesBySelectedOn(records), [records]);
  const reload = useCallback(async () => {
    if (!user || !ownerUid || user.uid !== ownerUid) { setLoading(false); return; }
    try { setError(null); setRecords(await listCompletedOccurrences(getFirebaseFirestore(), user.uid as OwnerId)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível carregar o histórico."); }
    finally { setLoading(false); }
  }, [user, ownerUid]);
  useEffect(() => { const task = window.setTimeout(() => void reload(), 0); return () => window.clearTimeout(task); }, [reload]);
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1).getDay();
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const visibleDays = Array.from({ length: daysInMonth }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
  const dayRecords = selectedDay ? grouped.get(selectedDay) ?? [] : [];
  async function correct(record: HistoricalRecord, placementId: string, marker: "completed" | "partial" | null) {
    if (!user || !authorized || pendingOccurrenceLocks.current.has(record.id)) return;
    pendingOccurrenceLocks.current.add(record.id);
    setPendingOccurrences((current) => new Set(current).add(record.id));
    setError(null);
    try {
      const updated = await setOccurrenceExerciseMarker(getFirebaseFirestore(), user.uid as OwnerId, record.id, placementId as never, marker ?? undefined);
      setRecords((current) => current.map((item) => item.id === updated.id ? updated as HistoricalRecord : item));
      setNotice("Marcação histórica atualizada."); setError(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível corrigir a marcação."); }
    finally {
      pendingOccurrenceLocks.current.delete(record.id);
      setPendingOccurrences((current) => { const next = new Set(current); next.delete(record.id); return next; });
    }
  }
  function renderRecord(record: HistoricalRecord) {
    return <HistorySnapshot key={record.id} snapshot={occurrenceToHistoryPresentation(record)} disabled={pendingOccurrences.has(record.id)} onMarkerChange={(id, marker) => void correct(record, id, marker)} />;
  }
  return <div className={styles.page}>
    <PageHeading title="Histórico" description="Consulte seus treinos concluídos pela data da atividade." />
    {error && <InlineNotice tone="error">{error}</InlineNotice>}{notice && <InlineNotice tone="success">{notice}</InlineNotice>}
    {pendingOccurrences.size > 0 && <p role="status">Salvando correção histórica…</p>}
    {authLoading || loading ? <p role="status">Carregando histórico…</p> : !authorized ? <p>Entre com a conta proprietária para consultar o histórico. <Link href="/login?next=%2Fhistory">Acessar</Link></p> : <>
      <section className={styles.calendar} aria-label="Calendário de atividades">
        <div className={styles.calendarToolbar}><button type="button" aria-label="Mês anterior" onClick={() => { setMonth(moveMonth(month, -1)); setSelectedDay(null); }}>‹</button><h2>{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(year, monthNumber - 1, 1))}</h2><button type="button" aria-label="Próximo mês" onClick={() => { setMonth(moveMonth(month, 1)); setSelectedDay(null); }}>›</button></div>
        <div className={styles.calendarGrid}>{["D", "S", "T", "Q", "Q", "S", "S"].map((label, index) => <span className={styles.weekday} key={`${label}${index}`}>{label}</span>)}{Array.from({ length: firstDay }, (_, index) => <span key={`blank-${index}`} />)}{visibleDays.map((day) => { const dayRecordsForDate = grouped.get(day) ?? []; return <button key={day} type="button" className={`${styles.dayButton} ${selectedDay === day ? styles.selectedDay : ""} ${dayRecordsForDate.length ? styles.hasActivity : ""}`} aria-pressed={selectedDay === day} onClick={() => setSelectedDay(day)}><span>{Number(day.slice(-2))}</span>{dayRecordsForDate.length > 0 && <small>{dayRecordsForDate.length}</small>}</button>; })}</div>
      </section>
      <section className={styles.history} aria-labelledby="history-list-title"><div className={styles.toolbar}><div><h2 id="history-list-title">{selectedDay ? `Atividades em ${selectedDay}` : "Atividades concluídas"}</h2><p>Estrutura e prescrições preservadas no snapshot de cada treino.</p></div></div>
        {selectedDay ? dayRecords.length ? <div className={styles.records}>{dayRecords.map(renderRecord)}</div> : <p>Nenhuma atividade concluída nesta data.</p> : <div className={styles.records}>{records.length ? [...grouped.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([date, group]) => <section key={date}><h3>{date}</h3>{group.map(renderRecord)}</section>) : <p>Seu histórico está vazio.</p>}</div>}
      </section>
    </>}
  </div>;
}
