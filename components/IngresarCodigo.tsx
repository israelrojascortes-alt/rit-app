"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Inicia una proyección nueva en esta pantalla (muestra un QR) o abre una existente con su código. */
export function IngresarCodigo() {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const limpio = codigo.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const valido = /^[A-HJ-KMNP-Z2-9]{6}$/.test(limpio);
  const nueva = () => {
    const c = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => ALFABETO[n % ALFABETO.length]).join("");
    router.push(`/vivo/${c}`);
  };
  return (
    <div className="space-y-5">
      <button type="button" className="btn-primary w-full py-3 text-base" onClick={nueva}>
        Iniciar proyección y mostrar QR
      </button>
      <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-grafito-medio">
        <span className="h-px flex-1 bg-grafito-linea" />o abra una proyección iniciada en el celular<span className="h-px flex-1 bg-grafito-linea" />
      </div>
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (valido) router.push(`/vivo/${limpio}`);
        }}
      >
        <input
          className="input text-center font-mono text-2xl font-bold uppercase tracking-[0.3em]"
          placeholder="ABC234"
          value={limpio}
          onChange={(e) => setCodigo(e.target.value)}
          aria-label="Código de proyección"
        />
        <button type="submit" className="btn-dark whitespace-nowrap" disabled={!valido}>
          Abrir
        </button>
      </form>
    </div>
  );
}
