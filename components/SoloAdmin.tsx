"use client";

import { useEffect, useState } from "react";

/** true si en este navegador hay una sesión de administrador iniciada (cookie visible rit_admin_ui). */
export function useEsAdmin() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    setAdmin(document.cookie.split("; ").some((c) => c === "rit_admin_ui=1"));
  }, []);
  return admin;
}

/** Muestra su contenido solo al administrador. */
export function SoloAdmin({ children }: { children: React.ReactNode }) {
  return useEsAdmin() ? <>{children}</> : null;
}
