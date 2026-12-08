import { createAdminClient } from "./supabase/server";
import { hoyAR, OFFSET } from "./reglas";
import { profeActual } from "./profe";
import { eventosGoogle, pisaGoogle } from "./google-calendar";

export type Disponibilidad = { id: string; weekday: number; start_time: string; biweekly: boolean; biweekly_anchor: string | null; active: boolean };

const DIA_MS = 86_400_000;

function sumarDias(fecha: string, n: number) {
  return new Date(Date.parse(fecha + "T12:00:00Z") + n * DIA_MS).toISOString().slice(0, 10);
}
function diaSemana(fecha: string) {
  return new Date(fecha + "T12:00:00Z").getUTCDay();
}

export type Ausencia = { desde: string; hasta: string; hora_desde: string | null; hora_hasta: string | null; solo_franja?: boolean | null; motivo?: string | null };

const aMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** ¿Una clase de `fecha` a las `hhmm` (de `duracion` minutos) cae en un día/franja sin clases? */
export function ausenciaPisa(a: Ausencia, fecha: string, hhmm: string, duracion = 60) {
  if (fecha < a.desde || fecha > a.hasta) return false;
  const ini = aMin(hhmm), fin = ini + duracion;
  // «Solo da clases de … a …»: bloquea todo lo que no entra completo en esa franja
  if (a.solo_franja) return !((!a.hora_desde || ini >= aMin(a.hora_desde)) && (!a.hora_hasta || fin <= aMin(a.hora_hasta)));
  return (!a.hora_hasta || ini < aMin(a.hora_hasta)) && (!a.hora_desde || fin > aMin(a.hora_desde));
}

/** ¿La ausencia es de día entero (sin franja horaria)? */
export const ausenciaDiaEntero = (a: Ausencia) => !a.hora_desde && !a.hora_hasta;

/** Horarios libres de los próximos `dias` días, como ISO con zona -03:00. */
export async function horariosLibres(dias = 21, margenHoras = 2) {
  const db = createAdminClient();
  const profe = await profeActual();
  const desde = hoyAR();
  const hasta = sumarDias(desde, dias);
  const [{ data: disp }, { data: feriados }, { data: bloqueos }, { data: ocupadas }, { data: ausencias }, { data: extras }, google] = await Promise.all([
    db.from("availability").select("*").eq("profe_id", profe).eq("active", true),
    db.from("holidays").select("date").eq("profe_id", profe).gte("date", desde).lte("date", hasta),
    db.from("blocked_slots").select("starts_at, ends_at").eq("profe_id", profe).lte("starts_at", hasta + "T23:59:59" + OFFSET).gte("ends_at", desde + "T00:00:00" + OFFSET),
    db.from("lessons").select("starts_at, duration_min").eq("profe_id", profe).in("status", ["reservada", "asistio"]).gte("starts_at", desde).lte("starts_at", hasta + "T23:59:59" + OFFSET),
    db.from("ausencias").select("desde, hasta, hora_desde, hora_hasta, solo_franja").eq("profe_id", profe).gte("hasta", desde).lte("desde", hasta),
    db.from("horarios_extra").select("fecha, start_time").eq("profe_id", profe).gte("fecha", desde).lte("fecha", hasta),
    eventosGoogle(profe, desde, hasta), // lo que la profe ya tiene en su Google Calendar
  ]);
  const feriado = new Set((feriados ?? []).map((f) => f.date));
  const tomado = new Set((ocupadas ?? []).map((x) => new Date(x.starts_at).getTime()));
  const bloqueado = (t: number) => (bloqueos ?? []).some((b) => Date.parse(b.starts_at) <= t && t < Date.parse(b.ends_at));
  const minimo = Date.now() + margenHoras * 3_600_000;

  const libres: string[] = [];
  for (let i = 0; i <= dias; i++) {
    const fecha = sumarDias(desde, i);
    if (feriado.has(fecha)) continue;
    if ((ausencias ?? []).some((a) => ausenciaDiaEntero(a) && fecha >= a.desde && fecha <= a.hasta)) continue;
    const horas = new Set<string>();
    for (const d of (disp ?? []) as Disponibilidad[]) {
      if (d.weekday !== diaSemana(fecha)) continue;
      if (d.biweekly && d.biweekly_anchor) {
        const semanas = Math.round((Date.parse(fecha) - Date.parse(d.biweekly_anchor)) / (7 * DIA_MS));
        if (semanas % 2 !== 0) continue;
      }
      horas.add(d.start_time.slice(0, 5));
    }
    for (const x of extras ?? []) if (x.fecha === fecha) horas.add(x.start_time.slice(0, 5));
    for (const h of horas) {
      const iso = `${fecha}T${h}:00${OFFSET}`;
      const t = Date.parse(iso);
      const pisa = (ocupadas ?? []).some((o) => Date.parse(o.starts_at) <= t && t < Date.parse(o.starts_at) + (o.duration_min ?? 60) * 60_000);
      if (t < minimo || tomado.has(t) || bloqueado(t) || pisa || pisaGoogle(google, t, t + 3_600_000)) continue;
      if ((ausencias ?? []).some((a) => ausenciaPisa(a, fecha, h))) continue;
      libres.push(iso);
    }
  }
  return libres.sort();
}

export { sumarDias, diaSemana };
