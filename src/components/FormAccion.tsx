"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { BotonCopiar } from "./BotonCopiar";
import { linkWhatsapp } from "@/lib/whatsapp";

/** Si la acción devuelve un `acceso`, se muestra el link para mandarlo también por WhatsApp. */
type Estado = { error?: string; ok?: string; acceso?: { link: string; telefono: string | null; nombre: string } };

/** Formulario que muestra el error o la confirmación que devuelve una acción del servidor. */
export function FormAccion({ action, children, className = "" }: {
  action: (prev: Estado, form: FormData) => Promise<Estado>; children: ReactNode; className?: string;
}) {
  const [estado, accion, pendiente] = useActionState<Estado, FormData>(action, {});
  const form = useRef<HTMLFormElement>(null);
  // Avisa que se guardó bien (una ventana que lo contiene se cierra sola), salvo que haya un link para mandar
  useEffect(() => {
    if (estado.ok && !estado.acceso) form.current?.dispatchEvent(new Event("accion-ok", { bubbles: true }));
  }, [estado]);
  const a = estado.acceso;
  const wpp = a ? linkWhatsapp(a.telefono, `¡Hola${a.nombre ? ` ${a.nombre.split(" ")[0]}` : ""}! Te paso el link para entrar a la app de las clases y crear tu contraseña (dura 7 días): ${a.link}`) : null;
  return (
    <form ref={form} action={accion} className={className} aria-busy={pendiente}>
      <fieldset disabled={pendiente} className="contents">{children}</fieldset>
      {estado.error && <p className="basis-full text-sm font-bold text-[#9B2C2C]">{estado.error}</p>}
      {estado.ok && <p className="basis-full text-sm font-bold text-petroleo">{estado.ok}</p>}
      {a && (
        <div className="flex basis-full flex-col gap-2 rounded-xl bg-crema p-3 text-sm sm:col-span-full">
          <p>También se lo podés mandar vos:</p>
          <div className="flex flex-wrap gap-2">
            {wpp && <a href={wpp} target="_blank" rel="noreferrer" className="rounded-xl bg-[#25D366] px-4 py-2 font-bold text-white hover:bg-[#1ebe5b]">Mandar por WhatsApp</a>}
            <BotonCopiar texto={a.link} />
          </div>
        </div>
      )}
    </form>
  );
}
