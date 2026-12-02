"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/components/firebase-auth-provider";

/**
 * Em /login e /register, se já existe usuário autenticado no Firebase
 * (ex.: Voltou do signInWithRedirect no mobile, ou sessão restaurada pelo
 * onAuthStateChanged), sincroniza a sessão server-side e manda para o
 * dashboard — sem depender de recarregar a página na mão.
 */
export function FirebaseAuthRedirect({ nextPath }: { nextPath?: string }) {
  const auth = useFirebaseAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!auth.configured || auth.loading || !auth.user) return;
    if (pathname !== "/login" && pathname !== "/register") return;
    let cancelled = false;
    void (async () => {
      await auth.syncServerSession();
      if (cancelled) return;
      router.replace(nextPath ?? "/dashboard");
      router.refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [auth, pathname, nextPath, router]);

  return null;
}
