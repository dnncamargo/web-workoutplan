"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { OwnerAccessNotice } from "@/components/auth/owner-access-notice";
import { Icon, type IconName } from "@/components/ui/icon";
import { getConfiguredOwnerUid, useAuth } from "@/features/auth/auth-provider";
import styles from "./app-shell.module.css";

const privateNavigation: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Hoje", icon: "home" },
  { href: "/calendar", label: "Calendário", icon: "calendar" },
  { href: "/workouts", label: "Fichas", icon: "layers" },
  { href: "/exercises", label: "Exercícios", icon: "dumbbell" },
  { href: "/history", label: "Evolução", icon: "chart" },
];

const publicNavigation: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Hoje", icon: "home" },
  { href: "/workouts", label: "Fichas", icon: "layers" },
  { href: "/exercises", label: "Exercícios", icon: "dumbbell" },
];

function isPublicRoute(pathname: string) {
  return pathname === "/" || pathname === "/login" || pathname === "/exercises" || pathname === "/workouts";
}

function LoadingState({ message }: Readonly<{ message: string }>) {
  return <p className={styles.loadingState} role="status">{message}</p>;
}

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, error, signOut } = useAuth();
  const ownerUid = getConfiguredOwnerUid();
  const ownerMatches = Boolean(user && ownerUid && user.uid === ownerUid);
  const publicRoute = isPublicRoute(pathname);
  const loginRoute = pathname === "/login";
  const requestedRoute = `${pathname}${typeof window === "undefined" ? "" : `${window.location.search}${window.location.hash}`}`;
  const loginHref = `/login?next=${encodeURIComponent(requestedRoute)}`;

  useEffect(() => {
    if (!publicRoute && !loading && !error && !user) router.replace(loginHref);
  }, [publicRoute, loading, error, user, loginHref, router]);

  if (loginRoute) return <main className={styles.authMain}>{children}</main>;

  if (!publicRoute) {
    if (loading) return <main className={styles.accessState}><LoadingState message="Verificando sua sessão…" /></main>;
    if (!user && error) {
      return (
        <main className={styles.accessState}>
          <section className={styles.denied}>
            <p className={styles.accessError} role="alert">{error}</p>
            <Link className={styles.signInLink} href={loginHref}>Ir para o acesso</Link>
          </section>
        </main>
      );
    }
    if (!user) return <main className={styles.accessState}><LoadingState message="Redirecionando para o acesso…" /></main>;
    if (!ownerUid) {
      return (
        <main className={styles.accessState}>
          <OwnerAccessNotice uid={user.uid} onSignOut={() => void signOut()} error={error} />
        </main>
      );
    }
    if (!ownerMatches) {
      return (
        <main className={styles.accessState}>
          <section className={styles.denied}>
            <span>ACESSO RESTRITO</span>
            <h1>Esta conta não tem acesso ao espaço privado.</h1>
            <p>Entre com a conta Google identificada como proprietária deste aplicativo.</p>
            <button type="button" onClick={() => void signOut()}>Sair desta conta</button>
            {error && <p className={styles.accessError} role="alert">{error}</p>}
          </section>
        </main>
      );
    }
  }

  const navigation = ownerMatches ? privateNavigation : publicNavigation;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Navegação principal">
        <Link className={styles.brand} href="/" aria-label="WorkoutPlan">
          <span className={styles.brandMark}>W</span>
          <span className={styles.brandText}>
            <strong>WorkoutPlan</strong>
            <small>Treinamento pessoal</small>
          </span>
        </Link>

        <div className={styles.navSectionLabel}>MEU TREINO</div>
        <nav className={styles.navList}>
          {navigation.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? styles.navLinkActive : styles.navLink}
                aria-current={active ? "page" : undefined}
              >
                <Icon name={item.icon} size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.sidebarFooterIcon}>
            <Icon name="activity" size={17} />
          </div>
          <div>
            <strong>Seu ritmo, sua evolução.</strong>
            <span>Um treino de cada vez.</span>
          </div>
        </div>
      </aside>

      <div className={styles.contentColumn}>
        <header className={styles.topbar}>
          <Link className={styles.mobileBrand} href="/">
            <span className={styles.brandMark}>W</span>
            <strong>WorkoutPlan</strong>
          </Link>
          <div className={styles.topbarActions}>
            <div className={styles.topbarContext}>
              {user ? "ESPAÇO PESSOAL" : "ACESSO PÚBLICO"}
            </div>

            {ownerMatches ? (
              <>
                <Link
                  href="/settings"
                  className={styles.settingsLink}
                  aria-label="Configurações"
                  title="Configurações"
                >
                  <Icon name="settings" size={19} />
                </Link>
                <button
                  type="button"
                  className={styles.signOutButton}
                  onClick={() => void signOut()}
                >
                  Sair
                </button>
              </>
            ) : user ? (
              <button
                type="button"
                className={styles.signOutButton}
                onClick={() => void signOut()}
              >
                Sair
              </button>
            ) : (
              <Link href="/login" className={styles.signInLink}>
                Entrar
              </Link>
            )}
          </div>
        </header>

        <main className={styles.main}>{children}</main>
      </div>

      <nav
        className={`${styles.mobileNavigation} ${ownerMatches ? styles.mobileNavigationPrivate : styles.mobileNavigationPublic}`}
        aria-label="Navegação principal"
      >
        {navigation.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={active ? styles.mobileNavLinkActive : styles.mobileNavLink}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
