"use client";

import { useState } from "react";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import styles from "./exercises.module.css";

export default function ExercisesPage() {
  const [search, setSearch] = useState("");

  return (
    <div className={styles.page}>
      <PageHeading
        title="Exercícios"
        description="Encontre movimentos e consulte suas informações de execução."
      />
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
        <p className={styles.help} id="exercise-search-help">A busca será aplicada aos exercícios cadastrados.</p>
        <div className={styles.results} aria-live="polite">
          <EmptyState
            icon="dumbbell"
            title={search ? "Nenhum resultado" : "Biblioteca vazia"}
            description={search ? "Nenhum exercício cadastrado corresponde a essa busca." : "Exercícios-base, variações e conjugados aparecerão aqui quando forem cadastrados."}
          />
        </div>
        <div className={styles.legend} aria-label="Tipos de exercício">
          <span>Identificação</span>
          <span className={styles.tag}>Base</span>
          <span className={styles.tag}>Variação</span>
          <span className={styles.tag}>Conjugado</span>
        </div>
      </section>
    </div>
  );
}
