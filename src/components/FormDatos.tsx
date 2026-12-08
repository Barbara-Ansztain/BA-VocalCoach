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
              <span className="w-24 shrink-0 text-sm font-bold">{d}</span>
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
export function FormDatos({ datos, accion, alumnoId, textoBoton = "Guardar mis datos" }: { datos: Datos; accion: Accion; alumnoId?: string; textoBoton?: string }) {
  return (
    <FormAccion action={accion} className="flex flex-col gap-5">
      {alumnoId && <input type="hidden" name="id" value={alumnoId} />}
      {SECCIONES.map((s) => (
        <fieldset key={s.titulo} className="tarjeta flex flex-col gap-4">
          <legend className="contents"><h2 className="font-serif text-2xl">{s.titulo}</h2></legend>
          {s.nota && <p className="-mt-2 text-sm">{s.nota}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            {s.campos.map((c) => (
              <label key={c.clave} className={`etiqueta ${c.tipo === "largo" || c.tipo === "franjas" ? "sm:col-span-2" : ""}`}>
                {c.pregunta}
                {c.ayuda && <span className="text-xs font-normal">{c.ayuda}</span>}
                <Entrada c={c} valor={datos[c.clave]} />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <button className="btn-primario sticky bottom-24 self-stretch shadow-lg sm:bottom-4 sm:self-end">{textoBoton}</button>
    </FormAccion>
  );
}
