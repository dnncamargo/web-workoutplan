import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/layout/page-heading";
import styles from "./home.module.css";

export const metadata: Metadata = { title: "Hoje" };

export default function HomePage() {
  return (
    <div className={styles.page}>
      <PageHeading
        title="Hoje"
        description="Escolha uma ficha para começar seu treino."
      />
      <section className={styles.section} aria-labelledby="available-workouts-title">
        <div className={styles.sectionHeading}>
          <h2 id="available-workouts-title">Treinos disponíveis</h2>
        </div>
        <EmptyState
          icon="layers"
          title="Nenhuma ficha disponível"
          description="As fichas disponíveis aparecerão aqui quando forem cadastradas."
          actionLabel="Ver fichas"
          actionHref="/workouts"
        />
      </section>
    </div>
  );
}
