"use client";

import { VisorCartilla, type Foco } from "./CartillaFoco";
import type { CartillaData } from "./Cartilla";

/**
 * Vista previa de la cartilla para pantallas grandes: columna fija al costado del formulario.
 * Se acerca al campo que se está llenando, de modo que el texto se lea mientras se escribe,
 * en vez de mostrar la hoja A3 completa encogida.
 */
export function CartillaPanel({ rit, foco, onAbrir }: { rit: CartillaData; foco: Foco; onAbrir: () => void }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="eyebrow">Vista previa de la cartilla</p>
        <button type="button" className="text-xs font-semibold text-naranjo-oscuro underline" onClick={onAbrir}>
          Ver hoja completa
        </button>
      </div>
      <VisorCartilla rit={rit} foco={foco} fraccionAlto={0.42} escalaMax={2.4} etiqueta="Vista previa de la cartilla" />
      <p className="mt-2 text-xs text-grafito-medio">
        {foco ? <><span className="font-semibold text-naranjo-oscuro">{foco.titulo}</span> · se actualiza mientras escribe</> : "Toque un campo para acercar esa parte de la cartilla"}
      </p>
    </div>
  );
}
