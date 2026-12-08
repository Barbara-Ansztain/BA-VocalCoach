"use client";

import { useEffect, useId, useRef, useState } from "react";

const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTOS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

/** "9" → "09:00", "930" → "09:30", "1815" → "18:15"; si no se entiende, devuelve lo escrito. */
function normalizar(v: string) {
  const d = v.replace(/\D/g, "");
  if (!d) return "";
  const [h, m] = d.length <= 2 ? [d, "00"] : d.length === 3 ? [d.slice(0, 1), d.slice(1)] : [d.slice(0, 2), d.slice(2, 4)];
  const hh = Number(h), mm = Number(m);
  return hh <= 23 && mm <= 59 ? `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}` : v;
}

/**
 * Campo de hora en formato 24 h (ej. 18:30). Se puede escribir (con o sin los dos puntos)
 * o tocar el relojito y elegir la hora y los minutos.
 */
export function CampoHora({ name, defaultValue, required, label, className = "campo" }: {
  name: string; defaultValue?: string; required?: boolean; label?: string; className?: string;
}) {
  const [valor, setValor] = useState(defaultValue?.slice(0, 5) ?? "");
  const [abierto, setAbierto] = useState(false);
  const [horaElegida, setHoraElegida] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);

  const [h, m] = valor.match(/^\d{2}:\d{2}$/) ? valor.split(":") : [null, null];
  const abrir = () => { setHoraElegida(h); setAbierto((x) => !x); };

  return (
    <div ref={caja} className="relative">
      <input
        name={name} value={valor} required={required} aria-label={label} inputMode="numeric" autoComplete="off"
        placeholder="hh:mm" pattern="([01]\d|2[0-3]):[0-5]\d" title="Hora en formato 24 h, por ejemplo 18:30"
        onChange={(e) => setValor(e.target.value.replace(/[^\d:]/g, "").slice(0, 5))}
        onBlur={() => setValor((v) => normalizar(v))}
        className={`${className} pr-12 tabular-nums`}
      />
      <button type="button" onClick={abrir} aria-label="Elegir la hora" aria-expanded={abierto} aria-controls={id}
        className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-lg text-petroleo hover:bg-crema">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      </button>
      {abierto && (
        <div id={id} role="dialog" aria-label="Elegir la hora"
          className="absolute right-0 z-50 mt-2 w-[min(19rem,calc(100vw-2.5rem))] rounded-2xl border border-arena bg-white p-3 text-ciruela shadow-2xl">
          <p className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-petroleo">Hora</p>
          <div className="grid grid-cols-6 gap-1">
            {HORAS.map((x) => (
              <button key={x} type="button" onClick={() => { setHoraElegida(x); setValor(`${x}:${m ?? "00"}`); }}
                className={`rounded-lg py-1.5 text-sm tabular-nums ${(horaElegida ?? h) === x ? "bg-petroleo font-bold text-white" : "hover:bg-crema"}`}>{x}</button>
            ))}
          </div>
          <p className="mt-3 mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-petroleo">Minutos</p>
          <div className="grid grid-cols-6 gap-1">
            {MINUTOS.map((x) => (
              <button key={x} type="button" onClick={() => { setValor(`${horaElegida ?? h ?? "00"}:${x}`); setAbierto(false); }}
                className={`rounded-lg py-1.5 text-sm tabular-nums ${m === x ? "bg-petroleo font-bold text-white" : "hover:bg-crema"}`}>{x}</button>
            ))}
          </div>
          <p className="mt-2 px-1 text-[11px] text-ciruela/60">Tocá la hora y después los minutos. También podés escribirla (ej. 1830).</p>
        </div>
      )}
    </div>
  );
}
