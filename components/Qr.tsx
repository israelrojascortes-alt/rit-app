"use client";

import { useMemo } from "react";
import { generarQR } from "@/lib/qr";

/** Código QR en SVG, nítido a cualquier tamaño y legible a distancia. */
export function Qr({ texto, className = "", titulo }: { texto: string; className?: string; titulo?: string }) {
  const { n, d } = useMemo(() => {
    const m = generarQR(texto);
    let path = "";
    m.forEach((fila, y) => fila.forEach((v, x) => { if (v) path += `M${x + 4},${y + 4}h1v1h-1z`; }));
    return { n: m.length + 8, d: path };
  }, [texto]);
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className={className} role="img" aria-label={titulo ?? `Código QR: ${texto}`} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
