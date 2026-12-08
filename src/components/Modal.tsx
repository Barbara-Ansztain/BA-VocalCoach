"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Ventana que se abre por encima de la página (con el fondo oscurecido).
 * Se cierra con la X, tocando afuera, con Escape, o sola cuando el formulario de adentro se guarda bien.
 */
export function Modal({ boton, titulo, subtitulo, botonClassName = "", children }: {
  boton: ReactNode; titulo: string; subtitulo?: string; botonClassName?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    let t: ReturnType<typeof setTimeout>;
    const listo = () => { t = setTimeout(() => d.close(), 900); };
    d.addEventListener("accion-ok", listo);
    return () => { d.removeEventListener("accion-ok", listo); clearTimeout(t); };
  }, []);
  return (
    <>
      <button type="button" className={botonClassName} onClick={() => ref.current?.showModal()}>{boton}</button>
      <dialog ref={ref} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="modal m-auto max-h-[90dvh] w-[min(94vw,30rem)] overflow-y-auto rounded-3xl bg-white p-0 text-ciruela shadow-2xl backdrop:bg-ciruela/45 backdrop:backdrop-blur-[2px]">
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl leading-tight">{titulo}</h2>
              {subtitulo && <p className="mt-1 text-sm text-ciruela/70">{subtitulo}</p>}
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-crema hover:bg-arena">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
