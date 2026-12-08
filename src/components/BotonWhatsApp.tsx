"use client";

import { useState } from "react";
import { armarMensaje, linkWhatsapp, type DatosWpp, type MensajeWpp } from "@/lib/whatsapp";

/** Botón que abre la lista de mensajes ya escritos, los completa con los datos y abre el chat de WhatsApp con el mensaje pegado. */
export function BotonWhatsApp({ telefono, nombre, acepta = true, datos, mensajes, preferido, texto = "WhatsApp", className = "" }: {
  telefono: string | null; nombre: string; acepta?: boolean; datos?: DatosWpp; mensajes: MensajeWpp[];
  preferido?: string; texto?: string; className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [elegido, setElegido] = useState<MensajeWpp | null>(null);
  const [borrador, setBorrador] = useState("");
  const [copiado, setCopiado] = useState(false);
  const completos: DatosWpp = { ...datos, nombre: nombre.split(" ")[0] };

  function elegir(m: MensajeWpp) {
    setElegido(m);
    setBorrador(armarMensaje(m.texto, completos));
    setCopiado(false);
  }
  function abrir() {
    setAbierto(true);
    const pref = preferido ? mensajes.find((m) => m.titulo === preferido) : null;
    if (pref) elegir(pref); else setElegido(null);
  }
  const link = linkWhatsapp(telefono, borrador);

  return (
    <>
      <button type="button" onClick={abrir} aria-label={texto ? undefined : `Mandar WhatsApp a ${nombre}`} title={texto ? undefined : "Mandar WhatsApp"}
        className={className || "inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-sm font-bold text-white hover:bg-[#1ebe5b]"}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.1-.2.3-.1.5.5.8 1 1.4 1.7 2 .7.6 1.4.9 1.9 1.1.2.1.4.1.5-.1l.7-.9c.2-.2.4-.2.6-.1l1.9.9c.2.1.4.2.4.3.1.2.1.8-.1 1.4Z" /></svg>
        {texto}
      </button>
      {abierto && (
        <div role="dialog" aria-modal="true" aria-label={`Mensaje de WhatsApp para ${nombre}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-ciruela/55 p-0 sm:items-center sm:p-4" onClick={() => setAbierto(false)}>
          <div className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-3xl bg-crema p-5 sm:rounded-3xl sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-serif text-2xl leading-tight">WhatsApp a {nombre.split(" ")[0]}</h2>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="text-2xl leading-none text-ciruela/60">×</button>
            </div>
            {!acepta && <p className="rounded-xl bg-lila-suave p-3 text-sm">Pidió no recibir recordatorios por WhatsApp. Mandale solo lo necesario.</p>}
            {!telefono && <p className="rounded-xl bg-lila-suave p-3 text-sm">No tiene WhatsApp cargado: agregalo en su ficha. Mientras tanto podés copiar el mensaje.</p>}

            {!elegido ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm">Elegí el mensaje:</p>
                {mensajes.map((m) => (
                  <button key={m.id} type="button" onClick={() => elegir(m)} className="rounded-2xl bg-white p-3 text-left hover:bg-arena">
                    <span className="block font-bold">{m.titulo}</span>
                    <span className="line-clamp-2 block text-sm text-ciruela/70">{armarMensaje(m.texto, completos)}</span>
                  </button>
                ))}
                {mensajes.length === 0 && <p className="text-sm">No tenés mensajes guardados. Agregalos en Configuración.</p>}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <button type="button" onClick={() => setElegido(null)} className="self-start text-sm underline">← Elegir otro mensaje</button>
                <label className="etiqueta">{elegido.titulo} · podés cambiar lo que quieras
                  <textarea value={borrador} onChange={(e) => setBorrador(e.target.value)} rows={6} className="campo text-[15px] leading-relaxed" />
                </label>
                <div className="flex flex-wrap gap-2">
                  {link && <a href={link} target="_blank" rel="noreferrer" onClick={() => setAbierto(false)} className="btn flex-1 bg-[#25D366] text-white hover:bg-[#1ebe5b]">Abrir chat de WhatsApp</a>}
                  <button type="button" className="btn-secundario" onClick={async () => { await navigator.clipboard.writeText(borrador).catch(() => {}); setCopiado(true); }}>
                    {copiado ? "¡Copiado!" : "Copiar"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
