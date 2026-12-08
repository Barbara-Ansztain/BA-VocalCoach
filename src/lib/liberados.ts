import { createAdminClient } from "./supabase/server";
import { horariosLibres } from "./agenda";
import { profeActual } from "./profe";

/**
 * Horarios que se liberaron porque se canceló una clase y que todavía se pueden reservar
 * (próximas 2 semanas). Lo ven todos los alumnos que usan la app.
 */
export async function horariosLiberados(dias = 14) {
  const [libres, profe] = await Promise.all([horariosLibres(dias), profeActual()]);
  if (!libres.length) return [];
  const { data: canceladas } = await createAdminClient().from("lessons").select("starts_at")
    .eq("profe_id", profe).eq("status", "cancelada").gte("starts_at", libres[0]).lte("starts_at", libres.at(-1)!);
  const liberadas = new Set((canceladas ?? []).map((c) => new Date(c.starts_at).getTime()));
  return libres.filter((l) => liberadas.has(new Date(l).getTime()));
}

/** ¿Este horario (ISO) sigue libre para reservar? */
export async function sigueLibre(inicio: string) {
  const t = new Date(inicio).getTime();
  return (await horariosLibres(60)).some((l) => new Date(l).getTime() === t);
}
