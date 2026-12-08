import ICAL from "ical.js";
import { createAdminClient } from "./supabase/server";

/** Un evento del Google Calendar de la profe, ya expandido (los que se repiten salen uno por día). */
export type EventoGoogle = {
  id: string;
  titulo: string;
  inicio: number; // ms
  fin: number; // ms
  todoElDia: boolean;
  fecha: string; // YYYY-MM-DD (para los de todo el día)
  hasta: string; // YYYY-MM-DD, último día que ocupa (para los de todo el día)
  bloquea: boolean; // false si en Google figura como "Disponible" o es de todo el día
};

const CACHE_MS = 5 * 60_000;
const cache = new Map<string, { t: number; texto: string }>();

/** Acepta lo que copie la profe (webcal:// o https://) y devuelve un link https válido, o null. */
export function normalizarLinkIcs(link: string) {
  const l = link.trim().replace(/^webcal:\/\//i, "https://");
  try {
    const u = new URL(l);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

async function bajar(url: string) {
  const guardado = cache.get(url);
  if (guardado && Date.now() - guardado.t < CACHE_MS) return guardado.texto;
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const texto = await r.text();
  if (!texto.includes("BEGIN:VCALENDAR")) throw new Error("No es un calendario");
  cache.set(url, { t: Date.now(), texto });
  return texto;
}

const fechaDe = (t: ICAL.Time) => t.toString().slice(0, 10);
const restarDia = (f: string) => new Date(Date.parse(f + "T12:00:00Z") - 86_400_000).toISOString().slice(0, 10);

/** Lee un .ics y devuelve los eventos que caen entre `desde` y `hasta` (ms). */
export function leerIcs(texto: string, desde: number, hasta: number, prefijo = ""): EventoGoogle[] {
  const raiz = new ICAL.Component(ICAL.parse(texto));
  for (const tz of raiz.getAllSubcomponents("vtimezone")) {
    try { ICAL.TimezoneService.register(tz); } catch { /* zona repetida o rara: se ignora */ }
  }
  const porUid = new Map<string, { madre?: ICAL.Event; cambios: ICAL.Event[] }>();
  for (const c of raiz.getAllSubcomponents("vevent")) {
    const ev = new ICAL.Event(c);
    const g = porUid.get(ev.uid) ?? { cambios: [] };
    if (ev.isRecurrenceException()) g.cambios.push(ev); else g.madre = ev;
    porUid.set(ev.uid, g);
  }

  const salida: EventoGoogle[] = [];
  const agregar = (ev: ICAL.Event, ini: ICAL.Time, fin: ICAL.Time, id: string) => {
    const comp = ev.component;
    if (String(comp.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED") return;
    const todoElDia = ini.isDate;
    // Los de todo el día no traen hora: se toman de 00:00 a 24:00 en Argentina
    const a = todoElDia ? Date.parse(`${fechaDe(ini)}T00:00:00-03:00`) : ini.toJSDate().getTime();
    const b = todoElDia ? Date.parse(`${fechaDe(fin ?? ini)}T00:00:00-03:00`) : (fin ?? ini).toJSDate().getTime();
    if (b <= desde || a >= hasta) return;
    const libre = String(comp.getFirstPropertyValue("transp") ?? "").toUpperCase() === "TRANSPARENT";
    salida.push({
      id: prefijo + id,
      titulo: ev.summary?.trim() || "Ocupado",
      inicio: a,
      fin: b,
      todoElDia,
      fecha: fechaDe(ini),
      hasta: todoElDia ? restarDia(fechaDe(fin ?? ini)) : fechaDe(ini),
      bloquea: !libre && !todoElDia,
    });
  };

  for (const [uid, { madre, cambios }] of porUid) {
    if (!madre) { // solo cambios sueltos (raro): se muestran tal cual
      for (const ev of cambios) agregar(ev, ev.startDate, ev.endDate, `${uid}-${ev.startDate}`);
      continue;
    }
    for (const ev of cambios) madre.relateException(ev);
    if (!madre.isRecurring()) {
      agregar(madre, madre.startDate, madre.endDate, uid);
      continue;
    }
    const it = madre.iterator();
    for (let i = 0, t = it.next(); t && i < 3000; i++, t = it.next()) {
      if (t.toJSDate().getTime() >= hasta) break;
      const d = madre.getOccurrenceDetails(t);
      agregar(d.item, d.startDate, d.endDate, `${uid}-${t}`);
    }
  }
  return salida.sort((x, y) => x.inicio - y.inicio);
}

/** Los calendarios que conectó la profe. */
export async function calendariosDe(profe: string) {
  const { data } = await createAdminClient().from("calendarios_externos").select("id, nombre, url").eq("profe_id", profe).order("created_at");
  return data ?? [];
}

/** Todos los eventos de los calendarios de la profe entre dos fechas (YYYY-MM-DD, horario de Argentina). Si uno falla, sigue con los demás. */
export async function eventosGoogle(profe: string, desde: string, hasta: string) {
  const cals = await calendariosDe(profe);
  if (!cals.length) return [];
  const a = Date.parse(`${desde}T00:00:00-03:00`);
  const b = Date.parse(`${hasta}T23:59:59-03:00`);
  const listas = await Promise.all(cals.map(async (c) => {
    try { return leerIcs(await bajar(c.url), a, b, c.id + ":"); } catch { return []; }
  }));
  return listas.flat().sort((x, y) => x.inicio - y.inicio);
}

/** Para Configuración: si el calendario se puede leer y cuántos eventos tiene en las próximas 2 semanas. */
export async function probarCalendario(url: string) {
  try {
    const ahora = Date.now();
    const evs = leerIcs(await bajar(url), ahora, ahora + 14 * 86_400_000);
    return { ok: true as const, cantidad: evs.length };
  } catch {
    return { ok: false as const, cantidad: 0 };
  }
}

/** ¿El rango [inicio, fin) se pisa con algún evento que ocupa? */
export function pisaGoogle(eventos: EventoGoogle[], inicio: number, fin: number) {
  return eventos.find((e) => e.bloquea && e.inicio < fin && inicio < e.fin);
}
