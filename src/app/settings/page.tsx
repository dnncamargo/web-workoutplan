import { PageHeading } from "@/components/layout/page-heading";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./settings.module.css";

export const metadata = { title: "Configurações" };

export default function SettingsPage() {
  return (
    <div className={styles.page}>
      <PageHeading title="Configurações" description="Preferências da sua conta e do seu espaço pessoal." />
      <EmptyState
        icon="settings"
        title="Nenhuma configuração disponível"
        description="As preferências poderão ser organizadas aqui quando os recursos de conta estiverem definidos."
      />
    </div>
  );
}
