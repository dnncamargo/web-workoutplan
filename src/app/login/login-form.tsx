"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { OwnerAccessNotice } from "@/components/auth/owner-access-notice";
import { InlineNotice } from "@/components/ui/inline-notice";
import { getConfiguredOwnerUid, useAuth } from "@/features/auth/auth-provider";
import styles from "./login.module.css";

export function LoginForm() {
  const router = useRouter();
  const { user, loading, error, signInWithGoogle, signOut } = useAuth();
  const ownerUid = getConfiguredOwnerUid();

  useEffect(() => {
    if (loading || !user) return;

    const requestedRoute = new URLSearchParams(window.location.search).get("next");
    if (!requestedRoute || !requestedRoute.startsWith("/") || requestedRoute.startsWith("//")) return;

    const destination = new URL(requestedRoute, window.location.origin);
    if (destination.origin !== window.location.origin || destination.pathname === "/login") return;

    router.replace(`${destination.pathname}${destination.search}${destination.hash}`);
  }, [loading, user, router]);

  return (
    <div className={styles.page}>
      <Link className={styles.brand} href="/" aria-label="WorkoutPlan — início">
        <span className={styles.brandMark}>W</span>
        <span><strong>WorkoutPlan</strong><small>Treinamento pessoal</small></span>
      </Link>

      <section className={styles.card} aria-labelledby="login-title">
        <span className={styles.eyebrow}>SEU ESPAÇO DE TREINAMENTO</span>
        <h1 id="login-title">Entre na sua conta</h1>
        <p className={styles.description}>Use sua conta Google para acessar e organizar seus treinos.</p>

        {loading ? (
          <p className={styles.status} role="status">Verificando sua sessão…</p>
        ) : user ? (
          <div className={styles.accountState}>
            <p className={styles.signedIn}>Conectado como <strong>{user.displayName || user.email || "Conta Google"}</strong>.</p>
            {ownerUid && user.uid === ownerUid ? (
              <Link className={styles.primaryButton} href="/">Ir para Hoje</Link>
            ) : ownerUid ? (
              <InlineNotice tone="error">Esta conta não tem acesso ao espaço privado deste aplicativo.</InlineNotice>
            ) : (
              <OwnerAccessNotice uid={user.uid} />
            )}
            <button className={styles.textButton} type="button" onClick={() => void signOut()}>Sair da conta</button>
          </div>
        ) : (
          <button className={styles.googleButton} type="button" onClick={() => void signInWithGoogle()}>
            <GoogleMark />
            Entrar com Google
          </button>
        )}

        {error && <InlineNotice tone="error" className={styles.errorSpacing}>{error}</InlineNotice>}
        <p className={styles.publicLinks}>
          Você também pode visitar <Link href="/exercises">Exercícios</Link> e <Link href="/workouts">Fichas</Link> sem entrar.
        </p>
      </section>
      <p className={styles.footer}>Seus dados de treinamento pertencem à sua conta.</p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="19" height="19">
      <path fill="#4285F4" d="M19.6 10.23c0-.68-.06-1.36-.18-2.02H10v3.83h5.38a4.6 4.6 0 0 1-2 3.02v2.48h3.23c1.9-1.76 2.99-4.36 2.99-7.31Z" />
      <path fill="#34A853" d="M10 20c2.7 0 4.97-.9 6.62-2.46l-3.23-2.48c-.9.6-2.04.96-3.39.96-2.6 0-4.8-1.75-5.59-4.1H1.08v2.56A10 10 0 0 0 10 20Z" />
      <path fill="#FBBC05" d="M4.41 11.92a6 6 0 0 1 0-3.84V5.52H1.08a10 10 0 0 0 0 8.96l3.33-2.56Z" />
      <path fill="#EA4335" d="M10 3.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 10 0a10 10 0 0 0-8.92 5.52l3.33 2.56C5.2 5.73 7.4 3.98 10 3.98Z" />
    </svg>
  );
}
