import { FormAccion } from "@/components/FormAccion";
import { DIAS_RECUPERO, FRANJAS, SECCIONES, type Campo, type Datos } from "@/lib/datos-alumno";

type Accion = (prev: { error?: string; ok?: string }, form: FormData) => Promise<{ error?: string; ok?: string }>;

function Entrada({ c, valor }: { c: Campo; valor: Datos[string] }) {
  const v = typeof valor === "string" ? valor : "";
  switch (c.tipo) {
    case "largo":
      return <textarea name={c.clave} defaultValue={v} rows={3} placeholder={c.ejemplo} className="campo" />;
    case "opciones":
      return (
        <select name={c.clave} defaultValue={v} className="campo">
          <option value="">—</option>
          {c.opciones!.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    case "si_no":
      return (
        <span className="flex gap-2">
          {["Sí", "No"].map((o) => (
            <label key={o} className="flex items-center gap-2 rounded-xl bg-crema px-4 py-2.5 has-[:checked]:bg-menta">
              <input type="radio" name={c.clave} value={o} defaultChecked={v === o} className="size-4 accent-petroleo" /> {o}
            </label>
          ))}
        </span>
      );
    case "franjas": {
      const marcadas = Array.isArray(valor) ? valor : [];
      return (
        <div className="flex flex-col gap-1.5">
          {DIAS_RECUPERO.map((d) => (
            <div key={d} className="flex flex-wrap items-center gap-1.5">
              <span className="w-[min(6rem,28%)] shrink-0 text-sm font-bold">{d}</span>
              {FRANJAS.map((f) => (
                <label key={f} className="flex cursor-pointer items-center gap-1.5 rounded-full bg-crema px-3 py-1.5 text-sm has-[:checked]:bg-menta">
                  <input type="checkbox" name={c.clave} value={`${d}-${f}`} defaultChecked={marcadas.includes(`${d}-${f}`)} className="size-4 accent-petroleo" /> {f}
                </label>
              ))}
            </div>
          ))}
          <p className="text-xs">Mañana: 8 a 12 · Mediodía: 12 a 15 · Tarde: 15 a 19 · Noche: 19 a 22</p>
        </div>
      );
    }
    default:
      return <input type={c.tipo === "fecha" ? "date" : c.tipo === "mail" ? "email" : c.tipo === "tel" ? "tel" : "text"} name={c.clave} defaultValue={v} placeholder={c.ejemplo} className="campo" />;
  }
}

/** Formulario de "Mis datos" (lo usa el alumno en su app y la profe desde la ficha). */
export function FormDatos({ datos, accion, alumnoId, textoBoton = "Guardar mis datos", compacto = false }: { datos: Datos; accion: Accion; alumnoId?: string; textoBoton?: string; compacto?: boolean }) {
  return (
    <FormAccion action={accion} className={`flex flex-col ${compacto ? "gap-3" : "gap-5"}`}>
      {alumnoId && <input type="hidden" name="id" value={alumnoId} />}
      {/* Cada sección se abre y se cierra (lo cerrado igual se guarda). Arranca abierta la primera. */}
      {SECCIONES.map((s, i) => {
        const llenos = s.campos.filter((c) => { const v = datos[c.clave]; return Array.isArray(v) ? v.length > 0 : !!v; }).length;
        return (
        <details key={s.titulo} open={i === 0} className={`group/sec ${compacto ? "rounded-xl bg-crema p-3 sm:p-4" : "tarjeta"}`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <h2 className={compacto ? "text-sm font-bold uppercase tracking-wide text-petroleo" : "font-serif text-[clamp(1.25rem,3.2vw,1.5rem)]"}>{s.titulo}</h2>
            <span className="flex shrink-0 items-center gap-2 text-xs">
              <span className={`chip ${llenos === s.campos.length ? "bg-menta" : "bg-arena"}`}>{llenos} de {s.campos.length}</span>
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 transition-transform group-open/sec:rotate-180"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </summary>
          <div className={`flex flex-col ${compacto ? "mt-3 gap-3" : "mt-4 gap-4"}`}>
          {s.nota && <p className="text-sm">{s.nota}</p>}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3 sm:gap-4">
            {s.campos.map((c) => (
              <label key={c.clave} className={`etiqueta min-w-0 ${c.tipo === "largo" || c.tipo === "franjas" ? "col-span-full" : ""}`}>
                {c.pregunta}
                {c.ayuda && <span className="text-xs font-normal">{c.ayuda}</span>}
                <Entrada c={c} valor={datos[c.clave]} />
              </label>
            ))}
          </div>
          </div>
        </details>
        );
      })}
      <button className="btn-primario sticky bottom-24 self-stretch shadow-lg sm:bottom-4 sm:self-end">{textoBoton}</button>
    </FormAccion>
  );
}
