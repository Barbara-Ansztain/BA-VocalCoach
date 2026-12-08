import { HORAS_ELEGIBLES } from "@/lib/reglas";

/** Campo de hora libre (cualquier minuto, ej. 15:15 o 22:30) con las horas de siempre como sugerencias. */
export function CampoHora({ name, defaultValue, required, label, className = "campo" }: {
  name: string; defaultValue?: string; required?: boolean; label?: string; className?: string;
}) {
  const lista = `sugeridas-${name}`;
  return (
    <>
      <input type="time" name={name} step={300} required={required} defaultValue={defaultValue} list={lista} aria-label={label} className={className} />
      <datalist id={lista}>{HORAS_ELEGIBLES.map((h) => <option key={h} value={h} />)}</datalist>
    </>
  );
}
