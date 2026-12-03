"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type OpcionSelector = { valor: string; etiqueta?: string; grupo?: string };

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Lista desplegable que funciona en celular.
 * Reemplaza a <input list> + <datalist>, que en varios navegadores de celular no muestra nada.
 * Siempre se puede escribir un valor que no está en la lista.
 */
export function Selector({
  valor,
  onChange,
  opciones,
  placeholder,
  disabled,
}: {
  valor: string;
  onChange: (v: string) => void;
  opciones: OpcionSelector[];
  placeholder?: string;
  disabled?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);

  // Si lo escrito coincide exacto con una opción, se muestran todas: así se puede cambiar de opción.
  // Nunca se recorta la lista: si falta una empresa, la gente cree que no está en el sistema.
  const filtradas = useMemo(() => {
    const q = norm(valor);
    const exacta = opciones.some((o) => norm(o.valor) === q);
    if (!q || exacta) return opciones;
    return opciones.filter((o) => norm(o.etiqueta ?? o.valor).includes(q) || norm(o.valor).includes(q));
  }, [opciones, valor]);

  // Cerrar al tocar fuera.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent | TouchEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("touchstart", fuera);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("touchstart", fuera);
    };
  }, [abierto]);

  useEffect(() => {
    if (abierto) lista.current?.querySelector('[data-activo="1"]')?.scrollIntoView({ block: "nearest" });
  }, [activo, abierto]);

  const abrir = () => {
    if (disabled) return;
    setActivo(0);
    setAbierto(true);
    // En celular el teclado tapa la pantalla: se deja el campo a la vista.
    setTimeout(() => caja.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
  };

  const elegir = (v: string) => {
    onChange(v);
    setAbierto(false);
    campo.current?.blur();
  };

  const teclas = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setAbierto(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!abierto) return abrir();
      setActivo((i) => Math.min(filtradas.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1))));
      return;
    }
    if (e.key === "Enter" && abierto && filtradas[activo]) {
      e.preventDefault();
      elegir(filtradas[activo].valor);
    }
  };

  return (
    <div className="relative" ref={caja}>
      <input
        ref={campo}
        className="input pr-10 disabled:bg-grafito-claro disabled:text-grafito-medio"
        value={valor}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={abierto}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          setActivo(0);
          if (!abierto) setAbierto(true);
        }}
        onFocus={abrir}
        onKeyDown={teclas}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        aria-label={abierto ? "Cerrar lista" : "Ver lista"}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-grafito-medio disabled:opacity-40"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (abierto ? setAbierto(false) : (campo.current?.focus(), abrir()))}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={abierto ? "rotate-180 transition" : "transition"}>
          <path d="M2 5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {abierto && (
        <ul
          ref={lista}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-grafito-linea bg-white py-1 shadow-xl"
          onMouseDown={(e) => e.preventDefault()}
        >
          {filtradas.length === 0 && (
            <li className="px-3 py-2 text-sm text-grafito-medio">Sin coincidencias · se guarda lo que usted escriba.</li>
          )}
          {filtradas.length > 25 && (
            <li className="sticky top-0 z-10 bg-white px-3 pb-1 pt-0.5 text-xs text-grafito-medio">
              {filtradas.length} opciones · escriba para buscar
            </li>
          )}
          {filtradas.map((o, i) => (
            <li key={o.valor + i}>
              {o.grupo && o.grupo !== filtradas[i - 1]?.grupo && (
                <p className="border-t border-grafito-linea px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-grafito-medio">{o.grupo}</p>
              )}
              <button
                type="button"
                data-activo={i === activo ? "1" : "0"}
                role="option"
                aria-selected={norm(o.valor) === norm(valor)}
                onClick={() => elegir(o.valor)}
                onMouseEnter={() => setActivo(i)}
                className={`block w-full px-3 py-2.5 text-left text-[15px] ${i === activo ? "bg-naranjo-claro text-naranjo-oscuro" : "text-grafito"} ${norm(o.valor) === norm(valor) ? "font-bold" : ""}`}
              >
                {o.etiqueta ?? o.valor}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
