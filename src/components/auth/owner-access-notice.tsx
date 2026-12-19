"use client";

import { useState } from "react";
import { InlineNotice } from "@/components/ui/inline-notice";
import styles from "./owner-access-notice.module.css";

type OwnerAccessNoticeProps = {
  uid: string;
  onSignOut?: () => void;
  error?: string | null;
};

export function OwnerAccessNotice({ uid, onSignOut, error }: Readonly<OwnerAccessNoticeProps>) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  async function copyUid() {
    try {
      await navigator.clipboard.writeText(uid);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  return (
    <section className={styles.notice} aria-labelledby="owner-uid-title">
      <span className={styles.eyebrow}>CONFIGURAÇÃO DA CONTA</span>
      <h2 id="owner-uid-title">Seu identificador de usuário</h2>
      <p>
        O acesso privado ainda não está habilitado. Configure este UID como
        <code>NEXT_PUBLIC_FIREBASE_OWNER_UID</code> no ambiente da aplicação.
      </p>
      <div className={styles.uidRow}>
        <span className={styles.uidLabel}>UID autenticado</span>
        <code className={styles.uid}>{uid}</code>
        <button className={styles.copyButton} type="button" onClick={copyUid}>
          {copied ? "Copiado" : "Copiar UID"}
        </button>
      </div>
      {copyError && <InlineNotice tone="warning" className={styles.copyErrorSpacing}>Não foi possível copiar. Selecione e copie o UID manualmente.</InlineNotice>}
      {error && <InlineNotice tone="error" className={styles.authErrorSpacing}>{error}</InlineNotice>}
      {onSignOut && (
        <button className={styles.signOutButton} type="button" onClick={onSignOut}>
          Sair da conta
        </button>
      )}
    </section>
  );
}
