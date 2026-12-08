"use client";

import { useEffect, useRef, useState } from "react";
import { TYC_CIERRE, type SeccionTyc } from "@/lib/tyc";

/** Texto de los términos. Avisa con onLeido cuando se llegó al final (o si entra entero sin bajar). */
export function TycTexto({ secciones, onLeido }: { secciones: SeccionTyc[]; onLeido?: () => void }) {
  const caja = useRef<HTMLDivElement>(null);

  function revisar() {
    const el = caja.current;
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 12) onLeido?.();
  }

  // Si el texto entra entero sin bajar, ya cuenta como leído
  useEffect(() => {
    const el = caja.current;
    if (el && el.scrollHeight <= el.clientHeight + 12) onLeido?.();
  }, [onLeido]);

  return (
    <div ref={caja} onScroll={revisar} tabIndex={0} aria-label="Términos y condiciones"
      className="flex max-h-[52vh] flex-col gap-2.5 overflow-y-auto rounded-2xl bg-white p-5 text-sm leading-relaxed">
      {secciones.map((s) => (
        <div key={s.titulo} className="flex flex-col gap-2">
          <h3 className="mt-1 text-[13px] font-bold uppercase tracking-[1.5px] text-petroleo">{s.titulo}</h3>
          {s.items.map((i) => <p key={i}>• {i}</p>)}
        </div>
      ))}
      <p className="mt-2">{TYC_CIERRE}</p>
    </div>
  );
}

/** Casilla "Leí y acepto": solo se puede tildar después de abrir los términos y leerlos hasta el final. */
export function AceptarTyc({ secciones, name = "tyc" }: { secciones: SeccionTyc[]; name?: string }) {
  const [abierto, setAbierto] = useState(false);
  const [leido, setLeido] = useState(false);
  const [aceptado, setAceptado] = useState(false);
  return (
    <>
      <label className="flex items-center gap-2.5 text-[15px]">
        <input type="checkbox" name={name} required checked={aceptado}
          onChange={(e) => {
            // Si todavía no los leyó, en vez de tildar se abren los términos
            if (!leido) { e.preventDefault(); setAbierto(true); return; }
            setAceptado(e.target.checked);
          }}
          className="size-5 accent-petroleo" />
        <span>
          Leí y acepto los{" "}
          <button type="button" onClick={() => setAbierto(true)} className="font-bold text-petroleo underline">términos y condiciones</button>
        </span>
      </label>
      {abierto && (
        <div role="dialog" aria-modal="true" aria-label="Términos y condiciones"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ciruela/55 p-4" onClick={() => setAbierto(false)}>
          <div className="flex max-h-[calc(100dvh-32px)] w-full max-w-2xl flex-col gap-4 rounded-3xl bg-crema p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <h2 className="titulo text-3xl">Antes de empezar</h2>
            <p className="text-[15px]">Estas son mis pautas, por una cuestión de orden y respeto por el espacio.</p>
            <TycTexto secciones={secciones} onLeido={() => setLeido(true)} />
            <div className="flex flex-wrap items-center justify-end gap-3">
              {!leido && <p className="mr-auto text-sm">Bajá hasta el final para poder aceptar.</p>}
              <button type="button" className="btn-secundario" onClick={() => setAbierto(false)}>Volver</button>
              <button type="button" disabled={!leido} className="btn-primario disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => { setAceptado(true); setAbierto(false); }}>
                Aceptar y continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
