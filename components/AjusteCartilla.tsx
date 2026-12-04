"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/** Escalas que se prueban, de mayor a menor. El piso evita letra ilegible: si ni así entra, la cartilla usa dos hojas. */
const PASOS = [1, 0.92, 0.86, 0.8, 0.74, 0.68, 0.64, 0.6, 0.56, 0.52, 0.5];

/** Alto útil de una hoja A3 horizontal con márgenes de 7 mm (283 mm), menos un margen de seguridad para el redondeo del navegador. */
export const ALTO_HOJA_MM = 278;

const MM = 3.7795;
const usarEfecto = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Deja la cartilla en una sola hoja. Mide el alto real, así que considera tanto la cantidad de riesgos
 * como el largo de los textos. Primero suelta los recuadros de actividad que quedaron en blanco
 * (sirven para escribir a mano, pero son lo primero que sobra) y recién después achica la letra.
 * Se monta dentro de la cartilla; busca su propio <article> contenedor.
 */
export function AjusteCartilla({ altoMm = ALTO_HOJA_MM }: { altoMm?: number }) {
  const ancla = useRef<HTMLSpanElement>(null);

  usarEfecto(() => {
    const art = ancla.current?.closest("article");
    if (!(art instanceof HTMLElement)) return;
    const limite = altoMm * MM;
    // offsetHeight ignora los transform de la vista previa y del proyector, a diferencia de getBoundingClientRect.
    const cabe = () => art.offsetHeight <= limite;

    const escala = (e: number) => {
      art.style.setProperty("--e", String(e));
      art.style.setProperty("--a", e < 1 ? "1" : "0");
    };

    const filas = Array.from(art.querySelectorAll<HTMLElement>("tr[data-relleno]"));
    const bloques = [...new Set(filas.map((f) => f.dataset.relleno))];
    /** Deja visibles los primeros n recuadros en blanco. */
    const enBlanco = (n: number) => filas.forEach((f) => (f.style.display = bloques.indexOf(f.dataset.relleno) < n ? "" : "none"));

    escala(1);
    for (let n = bloques.length; n >= 0; n--) {
      enBlanco(n);
      if (cabe()) return;
    }
    for (const e of PASOS.slice(1)) {
      escala(e);
      if (cabe()) return;
    }
  });

  return <span ref={ancla} hidden aria-hidden />;
}
