import { createAdminClient } from "./supabase/server";
import { hoyAR } from "./reglas";

// Calendario público de Google con los feriados de Argentina (en castellano).
const URL_FERIADOS = "https://calendar.google.com/calendar/ical/es.ar%23holiday%40group.v.calendar.google.com/public/basic.ics";

type Feriado = { date: string; name: string };

/** Lee el .ics de Google y se queda solo con los feriados (no con las «celebraciones» como el Día de la Madre). */
export function leerFeriados(ics: string): Feriado[] {
  const texto = ics.replace(/\r?\n[ \t]/g, ""); // une las líneas partidas
  const salida = new Map<string, string>();
  for (const bloque of texto.split("BEGIN:VEVENT").slice(1)) {
    const fecha = /DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})/.exec(bloque);
    const nombre = /\nSUMMARY:([^\r\n]*)/.exec(bloque)?.[1]?.trim();
    const desc = /\nDESCRIPTION:([^\r\n]*)/.exec(bloque)?.[1] ?? "";
    if (!fecha || !nombre || !/^(Día festivo|Public holiday)/i.test(desc)) continue;
    const date = `${fecha[1]}-${fecha[2]}-${fecha[3]}`;
    if (!salida.has(date)) salida.set(date, nombre.replace(/\\,/g, ",").replace(/\;/g, ";"));
  }
  return [...salida].map(([date, name]) => ({ date, name })).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Carga los feriados de Argentina de hoy hasta fin del año que viene para cada profe (o solo para una).
 * No pisa los que la profe cargó a mano, no vuelve a cargar los que quitó, y borra los que Google sacó.
 */
export async function sincronizarFeriados(profe?: string) {
  const r = await fetch(URL_FERIADOS, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Google respondió ${r.status}`);
  const hoy = hoyAR();
  const hasta = `${Number(hoy.slice(0, 4)) + 1}-12-31`;
  const feriados = leerFeriados(await r.text()).filter((f) => f.date >= hoy && f.date <= hasta);
  if (!feriados.length) throw new Error("No vinieron feriados");

  const db = createAdminClient();
  const { data: admins } = profe ? { data: [{ id: profe }] } : await db.from("profiles").select("id").eq("role", "admin");
  let agregados = 0;
  for (const { id } of admins ?? []) {
    const { data: ignorados } = await db.from("feriados_ignorados").select("date").eq("profe_id", id).gte("date", hoy);
    const saltear = new Set((ignorados ?? []).map((x) => x.date));
    const filas = feriados.filter((f) => !saltear.has(f.date)).map((f) => ({ profe_id: id, date: f.date, name: f.name, origen: "google" }));
    const { data: nuevos } = await db.from("holidays").upsert(filas, { onConflict: "profe_id,date", ignoreDuplicates: true }).select("date");
    agregados += nuevos?.length ?? 0;
    // Si el Gobierno movió o sacó un feriado, Google lo cambia: se borra el viejo que habíamos cargado
    const vigentes = new Set(feriados.map((f) => f.date));
    const { data: nuestros } = await db.from("holidays").select("date").eq("profe_id", id).eq("origen", "google").gte("date", hoy);
    const sobran = (nuestros ?? []).map((x) => x.date).filter((d) => !vigentes.has(d));
    if (sobran.length) await db.from("holidays").delete().eq("profe_id", id).eq("origen", "google").in("date", sobran);
  }
  return { feriados: feriados.length, agregados };
}
