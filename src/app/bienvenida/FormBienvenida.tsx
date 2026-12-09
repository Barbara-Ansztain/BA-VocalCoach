"use client";

import { useActionState, useState } from "react";
import { completarBienvenida, type EstadoForm } from "@/app/actions/auth";
import { TycTexto } from "@/components/Tyc";
import type { SeccionTyc } from "@/lib/tyc";
import { CampoContrasena } from "@/components/CampoContrasena";

export function FormBienvenida({ nombre, tyc, conGoogle = false }: { nombre: string; tyc: SeccionTyc[]; conGoogle?: boolean }) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(completarBienvenida, {});
  const [leido, setLeido] = useState(false);
  return (
    <form action={accion} className="flex flex-col gap-4">
      <div className="tarjeta grid gap-4 sm:grid-cols-2">
        <label className="etiqueta">Nombre y apellido<input name="nombre" defaultValue={nombre} required className="campo" /></label>
        <label className="etiqueta">{conGoogle ? <span>Contraseña <span className="text-xs font-normal">(opcional: ya entrás con Google)</span></span> : "Contraseña"}<CampoContrasena autoComplete="new-password" minLength={8} required={!conGoogle} /></label>
      </div>
      <h2 className="font-serif text-xl sm:text-2xl">Términos y condiciones</h2>
      <TycTexto secciones={tyc} onLeido={() => setLeido(true)} />
      <label className={`flex items-center gap-2.5 text-[15px] ${leido ? "" : "opacity-50"}`}>
        <input type="checkbox" name="tyc" required disabled={!leido} className="size-5 accent-petroleo" /> Leí y acepto los términos y condiciones
      </label>
      {!leido && <p className="-mt-2 text-sm">Bajá hasta el final de los términos para poder aceptarlos.</p>}
      {estado.error && <p className="text-sm font-bold text-[#9B2C2C]">{estado.error}</p>}
      <button disabled={pendiente} className="btn-primario self-end">Aceptar y continuar</button>
    </form>
  );
}
