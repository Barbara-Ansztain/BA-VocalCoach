// Crea reuniones de Zoom con una app "Server-to-Server OAuth" de la cuenta de Barbi.
// Si faltan las credenciales devuelve null y la clase se guarda sin link.

// Zoom necesita la hora local de Argentina sin "Z" (si se manda en UTC con zona, la corre 3 horas)
const PARTES = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
function horaLocal(d: Date) {
  const p = Object.fromEntries(PARTES.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}
const ZONA_ZOOM = "America/Argentina/Buenos_Aires";
// Clases de a uno: sin sala de espera; el alumno entra cuando la profe ya abrió la reunión
const AJUSTES = { join_before_host: false, waiting_room: false };

async function token() {
  const { ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET } = process.env;
  if (!ZOOM_ACCOUNT_ID || !ZOOM_CLIENT_ID || !ZOOM_CLIENT_SECRET) return null;
  const res = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${ZOOM_ACCOUNT_ID}`,
    {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(`${ZOOM_CLIENT_ID}:${ZOOM_CLIENT_SECRET}`).toString("base64") },
      cache: "no-store",
    },
  );
  if (!res.ok) throw new Error(`Zoom token: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token as string;
}

export async function crearReunionZoom(opts: { tema: string; inicio: Date; duracionMin: number }) {
  const t = await token();
  if (!t) return null;
  const res = await fetch(`https://api.zoom.us/v2/users/${encodeURIComponent(process.env.ZOOM_USER_EMAIL || "me")}/meetings`, {
    method: "POST",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: opts.tema,
      type: 2,
      start_time: horaLocal(opts.inicio),
      duration: opts.duracionMin,
      timezone: ZONA_ZOOM,
      settings: AJUSTES,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Zoom meeting: ${res.status} ${await res.text()}`);
  const m = await res.json();
  return { id: String(m.id), joinUrl: m.join_url as string };
}

/** Cambia el horario de una reunión existente: el link sigue siendo el mismo. Devuelve false si la reunión ya no existe. */
export async function actualizarReunionZoom(id: string, opts: { inicio: Date; duracionMin: number }) {
  const t = await token();
  if (!t) return false;
  const res = await fetch(`https://api.zoom.us/v2/meetings/${id}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    body: JSON.stringify({ start_time: horaLocal(opts.inicio), duration: opts.duracionMin, timezone: ZONA_ZOOM, settings: AJUSTES }),
    cache: "no-store",
  });
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`Zoom update: ${res.status} ${await res.text()}`);
  return true;
}

export async function borrarReunionZoom(id: string) {
  const t = await token();
  if (!t) return;
  await fetch(`https://api.zoom.us/v2/meetings/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${t}` } });
}

/** Prueba la conexión: crea una reunión de prueba y la borra (para Configuración). */
export async function probarZoom(): Promise<{ ok?: string; error?: string }> {
  try {
    const r = await crearReunionZoom({ tema: "Prueba BA - Vocal Coach", inicio: new Date(Date.now() + 3_600_000), duracionMin: 15 });
    if (!r) return { error: "Faltan ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID o ZOOM_CLIENT_SECRET en las variables de entorno." };
    await borrarReunionZoom(r.id);
    return { ok: "Zoom funciona: se creó una reunión de prueba y se borró." };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("Zoom token")) return { error: "Zoom rechazó las credenciales. Revisá Account ID, Client ID y Client Secret, y que la app esté activada." };
    if (/4711|scope/i.test(msg)) return { error: "A la app de Zoom le faltan permisos: agregá los scopes para crear y borrar reuniones y volvé a activarla." };
    return { error: `No se pudo crear la reunión: ${msg.slice(0, 200)}` };
  }
}

/** Link de anfitriona (entra como dueña de la reunión). Zoom lo vence a las pocas horas, así que se pide en el momento. */
export async function linkAnfitriona(id: string) {
  const t = await token();
  if (!t) return null;
  const res = await fetch(`https://api.zoom.us/v2/meetings/${id}`, { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
  if (!res.ok) return null;
  return ((await res.json()).start_url as string) ?? null;
}
