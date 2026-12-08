"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AYUDA, TEMAS, buscarAyuda, type Ayuda } from "@/lib/ayuda";

const FRECUENTES = ["nueva-clase", "cancelar-clase", "mover-clase", "registrar-pago", "agregar-alumno", "precios"];

function Respuesta({ a, abierta = false }: { a: Ayuda; abierta?: boolean }) {
  return (
    <details open={abierta} className="group rounded-2xl bg-white p-4 sm:p-5">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
        {a.pregunta}
        <span aria-hidden="true" className="mt-0.5 text-petroleo transition-transform group-open:rotate-45">＋</span>
      </summary>
      <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-relaxed">
        {a.pasos.map((p) => <li key={p}>{p}</li>)}
      </ol>
      {a.ir && <Link href={a.ir.href} className="btn-primario mt-4 inline-flex px-4 py-2 text-sm">{a.ir.texto} →</Link>}
    </details>
  );
}

export function BuscadorAyuda() {
  const [consulta, setConsulta] = useState("");
  const resultados = useMemo(() => buscarAyuda(consulta), [consulta]);
  const escribio = consulta.trim().length >= 3;

  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2">
        <span className="text-[15px]">Escribí tu duda como te salga, por ejemplo «cómo cancelo una clase» o «me pagaron en efectivo».</span>
        <input
          type="search" value={consulta} onChange={(e) => setConsulta(e.target.value)} autoFocus
          placeholder="¿Qué necesitás hacer?" aria-label="Buscar en la ayuda"
          className="campo text-lg"
        />
      </label>

      {!escribio && (
        <div className="flex flex-wrap gap-2">
          {FRECUENTES.map((id) => AYUDA.find((a) => a.id === id)!).map((a) => (
            <button key={a.id} type="button" onClick={() => setConsulta(a.pregunta.replace(/[¿?]/g, ""))} className="chip bg-lila-suave px-3 py-2 text-sm hover:bg-[#DCCBEA]">
              {a.pregunta.replace(/[¿?]/g, "")}
            </button>
          ))}
        </div>
      )}

      {escribio && (
        <section className="flex flex-col gap-3" aria-live="polite">
          {resultados.length > 0 ? (
            <>
              <h2 className="text-sm font-bold uppercase tracking-wide text-petroleo">Esto puede ayudarte</h2>
              {resultados.map((a, i) => <Respuesta key={a.id} a={a} abierta={i === 0} />)}
            </>
          ) : (
            <p className="rounded-2xl bg-white p-4">No encontré nada con esas palabras. Probá decirlo de otra forma (por ejemplo, «turno» o «clase», «plata» o «pago»), o buscá en la lista de abajo.</p>
          )}
        </section>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl">Todas las preguntas</h2>
        {TEMAS.map((tema) => (
          <div key={tema} className="flex flex-col gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-petroleo">{tema}</h3>
            {AYUDA.filter((a) => a.tema === tema).map((a) => <Respuesta key={a.id} a={a} />)}
          </div>
        ))}
      </section>
    </div>
  );
}
