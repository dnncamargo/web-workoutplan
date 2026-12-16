import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import styles from "./workouts.module.css";

export const metadata = { title: "Fichas" };

export default function WorkoutsPage() {
  return (
    <div className={styles.page}>
      <PageHeading
        title="Fichas"
        description="Organize seus exercícios em circuitos e mantenha suas prescrições em um só lugar."
        action={(
          <Link className={styles.createButton} href="/workouts/new">
            <Icon name="plus" size={18} />
            Nova ficha
          </Link>
        )}
      />
      <section className={styles.list} aria-label="Suas fichas">
        <EmptyState
          icon="layers"
          title="Nenhuma ficha cadastrada"
          description="Quando você tiver fichas, elas aparecerão aqui com seus circuitos e exercícios."
          actionLabel="Começar uma ficha"
          actionHref="/workouts/new"
        />
      </section>
    </div>
  );
}
