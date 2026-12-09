"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/** Botón de envío que se desactiva mientras carga (evita que se toque dos veces). */
export function BotonEnviar({ children, cargando = "Un momento…", className = "btn-primario" }: { children: ReactNode; cargando?: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} aria-busy={pending} className={`${className} disabled:opacity-70`}>{pending ? cargando : children}</button>;
}
