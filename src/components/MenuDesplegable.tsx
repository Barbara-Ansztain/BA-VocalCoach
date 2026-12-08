"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Menú del celular: una barra fija arriba y, al tocar las tres rayitas, un panel que se abre
 * por encima de la página (con el fondo oscurecido). Se cierra al elegir una opción, al tocar
 * afuera o con Escape, y mientras está abierto la página de atrás no se mueve.
 */
export function MenuDesplegable({ encabezado, oscuro = false, className = "", tourId, children }: {
  encabezado: ReactNode; oscuro?: boolean; className?: string; tourId?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const cerrar = () => { if (ref.current) ref.current.open = false; };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("keydown", tecla); document.documentElement.style.overflow = ""; };
  }, []);

  return (
    <details
      ref={ref}
      className={`group sticky top-0 z-40 ${className}`}
      onToggle={(e) => { document.documentElement.style.overflow = (e.currentTarget as HTMLDetailsElement).open ? "hidden" : ""; }}
      onClick={(e) => { if ((e.target as HTMLElement).closest("a, button, [data-cerrar]")) cerrar(); }}
    >
      <summary data-tour={tourId}
        className={`relative z-10 flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 shadow-sm [&::-webkit-details-marker]:hidden ${oscuro ? "bg-ciruela text-crema" : "border-b border-arena bg-crema text-ciruela"}`}>
        {encabezado}
        <span className={`flex size-11 items-center justify-center rounded-xl transition-colors ${oscuro ? "hover:bg-white/10 group-open:bg-white/10" : "bg-white hover:bg-arena group-open:bg-arena"}`} aria-label="Menú">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
            <path className="hidden group-open:block" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </span>
      </summary>
      {/* Fondo oscurecido: tocarlo cierra el menú */}
      <div data-cerrar aria-hidden="true" className="menu-fondo fixed inset-0 bg-ciruela/45 backdrop-blur-[2px]" />
      {/* Panel por encima de la página */}
      <div className={`menu-panel absolute inset-x-0 top-full z-10 max-h-[calc(100dvh-4.5rem)] overflow-y-auto rounded-b-3xl px-4 pt-3 pb-5 shadow-2xl ${oscuro ? "bg-ciruela text-crema" : "bg-crema text-ciruela"}`}>
        {children}
      </div>
    </details>
  );
}
