"use client";

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getFirebaseAuth } from "@/lib/firebase/client";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getAuthErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";

  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "O acesso com Google foi cancelado. Você pode tentar novamente.";
    case "auth/popup-blocked":
      return "O navegador bloqueou a janela de acesso. Permita pop-ups para este site e tente novamente.";
    case "auth/unauthorized-domain":
      return "Este domínio não está autorizado no Firebase Authentication.";
    case "auth/operation-not-allowed":
      return "O acesso com Google não está habilitado no Firebase Authentication.";
    case "auth/network-request-failed":
      return "Não foi possível conectar ao serviço de autenticação. Verifique sua conexão.";
    case "auth/invalid-api-key":
      return "A configuração do Firebase é inválida. Confira as variáveis locais.";
    default:
      return "Não foi possível concluir a autenticação. Tente novamente.";
  }
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    getFirebaseAuth()
      .then((auth) => {
        if (!active) return;
        unsubscribe = onAuthStateChanged(
          auth,
          (currentUser) => {
            setUser(currentUser);
            setLoading(false);
            setError(null);
          },
          (authError) => {
            setError(getAuthErrorMessage(authError));
            setLoading(false);
          },
        );
      })
      .catch((authError: unknown) => {
        if (!active) return;
        setError(authError instanceof Error
          ? authError.message
          : "Não foi possível inicializar a autenticação.");
        setLoading(false);
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      const auth = await getFirebaseAuth();
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (authError: unknown) {
      setError(getAuthErrorMessage(authError));
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      const auth = await getFirebaseAuth();
      await firebaseSignOut(auth);
    } catch (authError: unknown) {
      setError(getAuthErrorMessage(authError));
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const value = useMemo(
    () => ({ user, loading, error, signInWithGoogle, signOut, clearError }),
    [user, loading, error, signInWithGoogle, signOut, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}

export function getConfiguredOwnerUid(): string | null {
  const uid = process.env.NEXT_PUBLIC_FIREBASE_OWNER_UID?.trim();
  return uid || null;
}
