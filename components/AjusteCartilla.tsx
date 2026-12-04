"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/** Escalas que se prueban, de mayor a menor. El piso evita letra ilegible: si ni así entra, la cartilla usa dos hojas. */
const PASOS = [1, 0.92, 0.86, 0.8, 0.74, 0.68, 0.64, 0.6, 0.56, 0.52, 0.5];

/** Alto útil de una hoja A3 horizontal con márgenes de 7 mm (283 mm), menos un margen de seguridad para el redondeo del navegador. */
export const ALTO_HOJA_MM = 278;

const MM = 3.7795;
const usarEfecto = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Reduce la letra y el alto de las filas de la cartilla hasta que quepa en una sola hoja.
 * Mide el alto real, así que toma en cuenta tanto el número de riesgos como el largo de los textos.
 * Se monta dentro de la cartilla; busca su propio <article> contenedor.
 */
export function AjusteCartilla({ altoMm = ALTO_HOJA_MM }: { altoMm?: number }) {
  const ancla = useRef<HTMLSpanElement>(null);

  usarEfecto(() => {
    const art = ancla.current?.closest("article");
    if (!(art instanceof HTMLElement)) return;
    const limite = altoMm * MM;
    for (const e of PASOS) {
      art.style.setProperty("--e", String(e));
      art.style.setProperty("--a", e < 1 ? "1" : "0");
      // offsetHeight ignora los transform de la vista previa y del proyector, a diferencia de getBoundingClientRect.
      if (art.offsetHeight <= limite) return;
    }
  });

  return <span ref={ancla} hidden aria-hidden />;
}
