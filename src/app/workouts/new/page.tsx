import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { Icon } from "@/components/ui/icon";
import styles from "./new-workout.module.css";

export const metadata = { title: "Nova ficha" };

export default function NewWorkoutPage() {
  return (
    <div className={styles.page}>
      <PageHeading
        title="Nova ficha"
        description="Uma ficha reúne circuitos ordenados e a prescrição de cada exercício."
      />

      <form className={styles.form} aria-label="Estrutura de uma nova ficha">
        <section className={styles.panel} aria-labelledby="sheet-details-title">
          <div className={styles.sectionHeading}>
            <div>
              <h2 id="sheet-details-title">Identificação</h2>
              <p>Escolha um nome para reconhecer esta ficha.</p>
            </div>
            <span className={styles.step}>01</span>
          </div>
          <label className={styles.field}>
            <span>Nome da ficha</span>
            <input type="text" name="workout-name" placeholder="Ex.: Treino de força" disabled />
          </label>
        </section>

        <section className={styles.panel} aria-labelledby="circuits-title">
          <div className={styles.sectionHeading}>
            <div>
              <h2 id="circuits-title">Circuitos</h2>
              <p>Os exercícios mantêm uma ordem própria dentro de cada circuito.</p>
            </div>
            <span className={styles.step}>02</span>
          </div>

          <fieldset className={styles.circuit} disabled>
            <legend>Circuito</legend>
            <label className={styles.field}>
              <span>Nome do circuito <small>Opcional</small></span>
              <input type="text" name="circuit-name" placeholder="Nome do circuito" />
            </label>
            <div className={styles.emptyCircuit}>
              <Icon name="dumbbell" size={22} />
              <strong>Adicione exercícios em sequência</strong>
              <span>As prescrições pertencem à posição de cada exercício.</span>
              <Link href="/exercises">Consultar biblioteca</Link>
            </div>
          </fieldset>
        </section>

        <div className={styles.editorNote} role="note">
          <Icon name="info" size={18} />
          <p>O editor e o salvamento serão habilitados quando os contratos de fichas estiverem implementados.</p>
        </div>
        <div className={styles.actions}>
          <Link className={styles.cancelButton} href="/workouts">Voltar às fichas</Link>
          <button className={styles.saveButton} type="button" disabled>Salvar ficha</button>
        </div>
      </form>
    </div>
  );
}
