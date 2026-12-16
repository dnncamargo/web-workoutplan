"use client";

import { useState } from "react";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./history.module.css";

export default function HistoryPage() {
  const [month, setMonth] = useState("");

  return (
    <div className={styles.page}>
      <PageHeading
        title="Histórico"
        description="Consulte seus treinos concluídos pela data da atividade."
      />
      <section className={styles.history} aria-labelledby="history-list-title">
        <div className={styles.toolbar}>
          <div>
            <h2 id="history-list-title">Atividades concluídas</h2>
            <p>As fichas e seus exercícios são apresentados a partir do snapshot da atividade.</p>
          </div>
          <label className={styles.monthField}>
            <span>Período</span>
            <input type="month" value={month} onChange={(event) => setMonth(event.currentTarget.value)} />
          </label>
        </div>
        <div className={styles.records}>
          <EmptyState
            icon="history"
            title={month ? "Nenhum treino neste período" : "Seu histórico está vazio"}
            description="Treinos concluídos e seus snapshots aparecerão aqui, agrupados pela data em que foram realizados."
          />
        </div>
      </section>
    </div>
  );
}
