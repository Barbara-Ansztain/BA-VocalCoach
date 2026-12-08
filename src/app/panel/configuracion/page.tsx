import { connection } from "next/server";
import { BotonCopiar } from "@/components/BotonCopiar";
import { getPerfil } from "@/lib/auth";
import { calendariosDe, probarCalendario } from "@/lib/google-calendar";
import { CampoHora } from "@/components/CampoHora";
import { getMensajesWpp } from "@/lib/whatsapp-datos";
import { VARIABLES_WPP } from "@/lib/whatsapp";
import { createClient } from "@/lib/supabase/server";
import { getConfig, getPeriodosPrecio } from "@/lib/config";
import { formatoPesos, hoyAR } from "@/lib/reglas";
import { FormAccion } from "@/components/FormAccion";
import { actualizarFeriados, agregarCalendarioGoogle, quitarCalendarioGoogle, nuevoLinkCalendario, agregarMensajeWpp, borrarMensajeWpp, guardarMensajeWpp, mandarMailPrueba, mandarZoomPrueba, agregarAusencia, agregarDiaExtra, quitarDiaExtra, agregarFeriado, agregarHorario, borrarPrecioMes, guardarConfig, guardarPrecioMes, quitarAusencia, quitarFeriado, quitarHorario } from "@/app/actions/admin";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const nombreMes = (f: string) => `${MESES[Number(f.slice(5, 7)) - 1]} ${f.slice(0, 4)}`;

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export default async function Configuracion() {
  await connection(); // la hora actual se calcula en cada visita
  const supabase = await createClient();
  const [cfg, periodos, { data: ausencias }, { data: horarios }, { data: feriados }, { data: extras }] = await Promise.all([
    getConfig(),
    getPeriodosPrecio(),
    supabase.from("ausencias").select("*").gte("hasta", hoyAR()).order("desde"),
    supabase.from("availability").select("*").eq("active", true).order("weekday").order("start_time"),
    supabase.from("holidays").select("*").gte("date", new Date().toISOString().slice(0, 10)).order("date"),
    supabase.from("horarios_extra").select("*").gte("fecha", hoyAR()).order("fecha").order("start_time"),
  ]);
  const extrasPorDia = Map.groupBy(extras ?? [], (x) => x.fecha as string);
  const [mensajesWpp, perfil] = await Promise.all([getMensajesWpp(), getPerfil()]);
  const sitio = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const calendarios = perfil?.profe_id ? await Promise.all((await calendariosDe(perfil.profe_id)).map(async (c) => ({ ...c, prueba: await probarCalendario(c.url) }))) : [];
  const linkCalendario = perfil ? `${sitio}/api/calendario/${perfil.calendario_token}.ics` : "";
  return (
    <>
      <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">Configuración</h1>
      <div className="flex flex-wrap items-start gap-6">
        <section className="tarjeta flex flex-[1_1_360px] flex-col gap-3">
          <h2 className="font-serif text-xl sm:text-2xl">Horarios que ofrecés</h2>
          <p className="text-sm">Son los horarios de clase de la semana. Los que no ocupa ningún alumno fijo (o que se liberan por una cancelación) los pueden reservar los alumnos.</p>
          {/* Un renglón por día con sus horas como chips: entra todo sin hacer bajar la página */}
          <div className="flex flex-col divide-y divide-arena">
            {[...Map.groupBy(horarios ?? [], (h) => h.weekday)].map(([dia, hs]) => (
              <div key={dia} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-start sm:gap-4">
                <strong className="w-24 shrink-0 pt-1">{DIAS[dia]}</strong>
                <div className="flex flex-wrap gap-1.5">
                  {hs.map((h) => (
                    <form key={h.id} action={quitarHorario} className="flex items-center gap-1 rounded-full bg-crema py-1 pl-3 pr-1 text-sm">
                      <input type="hidden" name="id" value={h.id} />
                      <span>{h.start_time.slice(0, 5)}{h.biweekly ? " · c/15 días" : ""}</span>
                      <button aria-label={`Quitar ${DIAS[dia]} ${h.start_time.slice(0, 5)}`} title="Quitar" className="flex size-6 items-center justify-center rounded-full text-ciruela/60 hover:bg-arena hover:text-ciruela">×</button>
                    </form>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <FormAccion action={agregarHorario} className="flex flex-wrap items-end gap-3 pt-2">
            <label className="etiqueta">Día<select name="dia" defaultValue="1" className="campo">{DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
            <label className="etiqueta">Hora<CampoHora name="hora" required /></label>
            <label className="flex items-center gap-2 pb-3"><input type="checkbox" name="quincenal" className="size-5 accent-petroleo" /> Cada 15 días</label>
            <label className="etiqueta">Desde (si es quincenal)<input type="date" name="desde" className="campo" /></label>
            <button className="btn-primario">Agregar</button>
          </FormAccion>
        </section>
        <section className="tarjeta flex flex-[1_1_300px] flex-col gap-3">
          <h2 className="font-serif text-xl sm:text-2xl">Feriados</h2>
          <p className="text-sm">Esos días no se puede reservar. Se recuperan en los meses de 5 clases. Los feriados de Argentina se cargan solos desde Google y se actualizan todos los días; si un feriado trabajás, quitalo y no vuelve a aparecer.</p>
          {(() => {
            const fila = (f: { date: string; name: string; origen: string }) => (
              <form key={f.date} action={quitarFeriado} className="flex items-center justify-between gap-3 border-b border-arena py-2">
                <input type="hidden" name="fecha" value={f.date} />
                <span className="min-w-0 text-sm"><strong className="capitalize">{new Date(f.date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" })}</strong> · {f.name}
                  {f.origen === "google" && <span className="ml-1.5 chip bg-arena">automático</span>}</span>
                <button className="shrink-0 text-sm underline">Quitar</button>
              </form>
            );
            const lista = (feriados ?? []) as { date: string; name: string; origen: string }[];
            return (
              <>
                {lista.slice(0, 6).map(fila)}
                {lista.length > 6 && (
                  <details className="group/fer">
                    <summary className="cursor-pointer list-none py-2 text-sm font-bold text-petroleo [&::-webkit-details-marker]:hidden">
                      <span className="group-open/fer:hidden">Ver los {lista.length - 6} que siguen</span><span className="hidden group-open/fer:inline">Ver menos</span>
                    </summary>
                    {lista.slice(6).map(fila)}
                  </details>
                )}
              </>
            );
          })()}
          <FormAccion action={actualizarFeriados} className="flex flex-wrap items-center gap-3">
            <button className="btn-secundario px-4 py-2 text-sm">Actualizar feriados ahora</button>
          </FormAccion>
          <FormAccion action={agregarFeriado} className="flex flex-wrap items-end gap-3 pt-2">
            <label className="etiqueta">Fecha<input type="date" name="fecha" required className="campo" /></label>
            <label className="etiqueta flex-1">Nombre<input name="nombre" className="campo" placeholder="Feriado" /></label>
            <button className="btn-primario">Agregar</button>
          </FormAccion>
        </section>
      </div>
      <section className="tarjeta flex flex-col gap-4">
        <h2 className="titulo text-2xl">Precios por mes</h2>
        <p className="text-sm">Cargá los precios desde el mes en que cambian. Rigen desde ese mes en adelante, hasta que cargues otros. Se usan en las cuotas, las clases sueltas, la página y los términos.</p>
        <div className="flex flex-col divide-y divide-arena">
          {periodos.length === 0 && <p className="py-2 text-sm">Todavía no cargaste precios por mes: se usan los precios base.</p>}
          {periodos.map((p) => (
            <form key={p.desde} action={borrarPrecioMes} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
              <input type="hidden" name="desde" value={p.desde} />
              <strong className="w-40 first-letter:uppercase">Desde {nombreMes(p.desde)}</strong>
              <span className="text-sm">Suelta {formatoPesos(p.precios.suelta)}</span>
              <span className="text-sm">2 clases {formatoPesos(p.precios.mensual_2)}</span>
              <span className="text-sm">4 clases {formatoPesos(p.precios.mensual_4)}</span>
              <button className="ml-auto text-sm underline">Borrar</button>
            </form>
          ))}
        </div>
        <FormAccion action={guardarPrecioMes} className="grid gap-3 rounded-xl bg-crema p-3 sm:grid-cols-5 sm:items-end">
          <label className="etiqueta">Desde el mes<input type="month" name="mes" required defaultValue={new Date(Date.UTC(Number(hoyAR().slice(0, 4)), Number(hoyAR().slice(5, 7)), 1)).toISOString().slice(0, 7)} className="campo" /></label>
          <label className="etiqueta">Clase suelta ($)<input name="suelta" inputMode="numeric" required className="campo" /></label>
          <label className="etiqueta">Mensual 2 ($)<input name="mensual_2" inputMode="numeric" required className="campo" /></label>
          <label className="etiqueta">Mensual 4 ($)<input name="mensual_4" inputMode="numeric" required className="campo" /></label>
          <button className="btn-primario">Guardar</button>
        </FormAccion>
      </section>
      <section className="tarjeta flex flex-col gap-3">
        <h2 className="titulo text-2xl">Días sin clases (tus vacaciones)</h2>
        <p className="text-sm">Esos días no se generan clases ni se puede reservar. Si ya había clases, se cancelan para que las reprogrames. Si algún día trabajás un rato, poné la franja: elegís si es la franja en la que <strong>no</strong> das clases o la única en la que <strong>sí</strong> das. Sin horas es el día entero.</p>
        {(ausencias ?? []).map((a) => (
          <form key={a.id} action={quitarAusencia} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-arena px-3 py-2">
            <input type="hidden" name="id" value={a.id} />
            <span className="text-sm"><strong>{a.desde === a.hasta ? `${a.desde.slice(8)}/${a.desde.slice(5, 7)}` : `${a.desde.slice(8)}/${a.desde.slice(5, 7)} al ${a.hasta.slice(8)}/${a.hasta.slice(5, 7)}`}</strong>
              {a.hora_desde || a.hora_hasta ? ` · ${a.solo_franja ? "solo das clases" : "sin clases"} de ${a.hora_desde?.slice(0, 5) ?? "00:00"} a ${a.hora_hasta?.slice(0, 5) ?? "24:00"}` : " · todo el día"}{a.motivo ? ` · ${a.motivo}` : ""}</span>
            <button className="text-sm underline">Quitar</button>
          </form>
        ))}
        <FormAccion action={agregarAusencia} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-end gap-3">
          <label className="etiqueta">Desde el día<input type="date" name="desde" required className="campo" /></label>
          <label className="etiqueta">Hasta el día <span className="text-xs font-normal">(opcional)</span><input type="date" name="hasta" className="campo" /></label>
          <label className="etiqueta">Esos días
            <select name="modo" defaultValue="sin" className="campo"><option value="sin">No doy clases…</option><option value="solo">Solo doy clases…</option></select>
          </label>
          <label className="etiqueta">desde la hora <span className="text-xs font-normal">(vacío = todo el día)</span><CampoHora name="hora_desde" /></label>
          <label className="etiqueta">hasta la hora <span className="text-xs font-normal">(vacío = fin del día)</span><CampoHora name="hora_hasta" /></label>
          <label className="etiqueta">Motivo<input name="motivo" placeholder="Vacaciones" className="campo" /></label>
          <button className="btn-primario">Agregar</button>
        </FormAccion>
      </section>
      <section className="tarjeta flex flex-col gap-3">
        <h2 className="titulo text-2xl">Días extra con clases</h2>
        <p className="text-sm">Para excepciones, como los sábados de diciembre. Esos horarios aparecen libres en la agenda y los alumnos los pueden reservar, solo en esas fechas.</p>
        {[...extrasPorDia].map(([fecha, hs]) => (
          <form key={fecha} action={quitarDiaExtra} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lila-suave px-3 py-2">
            <input type="hidden" name="fecha" value={fecha} />
            <span className="text-sm"><strong className="first-letter:uppercase">{new Date(fecha + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "numeric" })}</strong> · {hs.map((h) => h.start_time.slice(0, 5)).join(" · ")}</span>
            <button className="text-sm underline">Quitar</button>
          </form>
        ))}
        <FormAccion action={agregarDiaExtra} className="grid gap-3 sm:grid-cols-6 sm:items-end">
          <label className="etiqueta">Desde<input type="date" name="desde" required className="campo" /></label>
          <label className="etiqueta">Hasta<input type="date" name="hasta" className="campo" /></label>
          <label className="etiqueta">Solo los<select name="dia" defaultValue="6" className="campo"><option value="">Todos los días</option>{DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
          <label className="etiqueta">Primera clase<CampoHora name="hora_desde" required defaultValue="10:00" /></label>
          <label className="etiqueta">Última clase<CampoHora name="hora_hasta" defaultValue="13:00" /></label>
          <button className="btn-primario">Agregar</button>
        </FormAccion>
      </section>
      <section className="tarjeta flex flex-col gap-3">
        <h2 className="titulo text-2xl">Google Calendar</h2>
        <h3 className="font-bold">Tu Google Calendar en la app</h3>
        <p className="text-sm">Lo que ya tenés anotado en tu Google aparece en la Agenda (rayado, solo lo ves vos), y la app no ofrece a los alumnos horarios que se pisen con eso. Los cambios que hagas en Google se ven en la app en unos minutos.</p>
        {calendarios.length > 0 && (
          <div className="flex flex-col gap-2">
            {calendarios.map((c) => (
              <form key={c.id} action={quitarCalendarioGoogle} className="flex flex-wrap items-center gap-2 rounded-xl bg-crema px-3 py-2 text-sm">
                <input type="hidden" name="id" value={c.id} />
                <strong className="min-w-0 flex-1 truncate">{c.nombre}</strong>
                <span className={c.prueba.ok ? "text-petroleo" : "text-[#B4532A]"}>{c.prueba.ok ? `Conectado · ${c.prueba.cantidad} ${c.prueba.cantidad === 1 ? "evento" : "eventos"} en 2 semanas` : "No se puede leer: volvé a conectarlo"}</span>
                <button className="underline">Desconectar</button>
              </form>
            ))}
          </div>
        )}
        <details className="rounded-2xl bg-menta p-3 text-sm" open={calendarios.length === 0}>
          <summary className="cursor-pointer font-bold">{calendarios.length ? "Conectar otro calendario" : "Conectar mi Google Calendar"}</summary>
          <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5">
            <li>En la compu, abrí <a href="https://calendar.google.com/calendar/u/0/r/settings" target="_blank" rel="noreferrer" className="font-bold underline">la configuración de Google Calendar</a>.</li>
            <li>A la izquierda, en «Configuración de mis calendarios», tocá tu nombre.</li>
            <li>Bajá hasta «Integrar el calendario» y copiá la <strong>Dirección secreta en formato iCal</strong> (tocá el ojito y después copiar).</li>
            <li>Pegala acá abajo y tocá Conectar.</li>
          </ol>
          <FormAccion action={agregarCalendarioGoogle} className="mt-3 flex flex-col gap-2">
            <label className="etiqueta">Dirección secreta en formato iCal<input name="url" required className="campo" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" /></label>
            <label className="etiqueta">Nombre (opcional)<input name="nombre" className="campo" placeholder="Ej. Personal" /></label>
            <button className="btn-primario self-start px-4 py-2 text-sm">Conectar</button>
          </FormAccion>
        </details>
        <h3 className="mt-2 font-bold">Tus clases en tu Google Calendar</h3>
        <p className="text-sm">Al revés: tus clases aparecen solas en tu Google Calendar, con el nombre del alumno y el link de Zoom. Lo hacés una sola vez:</p>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
          <li>Copiá este link.</li>
          <li>Abrí <strong>calendar.google.com</strong> en la compu. A la izquierda, al lado de «Otros calendarios», tocá <strong>＋</strong> y elegí <strong>Desde URL</strong>.</li>
          <li>Pegá el link y tocá <strong>Agregar calendario</strong>. Listo: también aparece en tu celular.</li>
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-crema px-3 py-2 text-xs">{linkCalendario}</code>
          <BotonCopiar texto={linkCalendario} />
        </div>
        <p className="text-xs">Google lo actualiza solo cada algunas horas. No compartas este link: quien lo tenga ve tus clases.{" "}
          <button formAction={nuevoLinkCalendario} form="form-calendario" className="underline">Cambiar el link</button> si alguna vez lo compartiste sin querer.</p>
        <form id="form-calendario" action={nuevoLinkCalendario} />
      </section>
      <section className="tarjeta flex flex-col gap-3">
        <h2 className="titulo text-2xl">Mensajes de WhatsApp</h2>
        <p className="text-sm">Los mensajes ya escritos que elegís con el botón de WhatsApp (en Hoy, en cada clase, en la ficha y en Pagos). Las palabras entre llaves se completan solas:</p>
        <p className="flex flex-wrap gap-1.5 text-xs">
          {VARIABLES_WPP.map(([v, d]) => <span key={v} className="chip bg-arena"><strong className="mr-1">{v}</strong>{d}</span>)}
        </p>
        <div className="flex flex-col gap-2">
          {mensajesWpp.map((m) => (
            <details key={m.id} className="rounded-2xl bg-crema p-3">
              <summary className="cursor-pointer font-bold">{m.titulo}<span className="ml-2 font-normal text-ciruela/60 text-sm">· editar</span></summary>
              <FormAccion action={guardarMensajeWpp} className="mt-3 flex flex-col gap-2">
                <input type="hidden" name="id" value={m.id} />
                <label className="etiqueta">Nombre<input name="titulo" defaultValue={m.titulo} className="campo" /></label>
                <label className="etiqueta">Texto<textarea name="texto" defaultValue={m.texto} rows={4} className="campo" /></label>
                <div className="flex flex-wrap items-center gap-3">
                  <button className="btn-primario px-4 py-2 text-sm">Guardar</button>
                  <button formAction={borrarMensajeWpp} className="text-sm underline">Borrar este mensaje</button>
                </div>
              </FormAccion>
            </details>
          ))}
        </div>
        <details className="rounded-2xl border-[1.5px] border-dashed border-arena p-3">
          <summary className="cursor-pointer font-bold text-petroleo">＋ Agregar un mensaje</summary>
          <FormAccion action={agregarMensajeWpp} className="mt-3 flex flex-col gap-2">
            <label className="etiqueta">Nombre<input name="titulo" placeholder="Ej. Feliz cumpleaños" className="campo" /></label>
            <label className="etiqueta">Texto<textarea name="texto" rows={4} placeholder="¡Hola {nombre}! ..." className="campo" /></label>
            <button className="btn-primario self-start px-4 py-2 text-sm">Agregar</button>
          </FormAccion>
        </details>
      </section>
      <section className="tarjeta flex flex-col gap-3">
        <h2 className="titulo text-2xl">Mails y Zoom</h2>
        <p className="text-sm">Los avisos de consultas nuevas te llegan a {process.env.ADMIN_EMAIL || "(falta configurar el mail)"}. Probá que salgan bien:</p>
        <FormAccion action={mandarMailPrueba} className="flex flex-wrap items-center gap-3">
          <button className="btn-secundario">Enviar mail de prueba</button>
        </FormAccion>
        <p className="text-sm">Las clases online crean su reunión de Zoom solas. Probá la conexión:</p>
        <FormAccion action={mandarZoomPrueba} className="flex flex-wrap items-center gap-3">
          <button className="btn-secundario">Probar Zoom</button>
        </FormAccion>
      </section>
      <FormAccion action={guardarConfig} className="tarjeta grid gap-4 sm:grid-cols-3">
        <h2 className="titulo text-2xl sm:col-span-3">Reglas y precios base</h2>
        <p className="text-sm sm:col-span-3">Los precios base valen para los meses que no tengan precios propios (abajo).</p>
        <label className="etiqueta">Clase suelta ($)<input name="suelta" inputMode="numeric" defaultValue={cfg.preciosBase.suelta} className="campo" /></label>
        <label className="etiqueta">Mensual 2 clases ($)<input name="mensual_2" inputMode="numeric" defaultValue={cfg.preciosBase.mensual_2} className="campo" /></label>
        <label className="etiqueta">Mensual 4 clases ($)<input name="mensual_4" inputMode="numeric" defaultValue={cfg.preciosBase.mensual_4} className="campo" /></label>
        <label className="etiqueta">Avisar la cuota con anticipación
          <select name="dias_aviso" defaultValue={String(cfg.diasAviso)} className="campo">
            {[[0, "Solo el día del vencimiento"], [1, "1 día antes"], [2, "2 días antes"], [3, "3 días antes"], [4, "4 días antes"], [5, "5 días antes"], [7, "Una semana antes"], [10, "10 días antes"], [14, "Dos semanas antes"], [21, "Tres semanas antes"], [30, "Un mes antes"]]
              .concat([0, 1, 2, 3, 4, 5, 7, 10, 14, 21, 30].includes(cfg.diasAviso) ? [] : [[cfg.diasAviso, `${cfg.diasAviso} días antes`]])
              .map(([d, t]) => <option key={d} value={d}>{t}</option>)}
          </select>
        </label>
        <label className="etiqueta">Se paga sin recargo hasta el día (inclusive)<input name="vencimiento" type="number" min={1} max={28} defaultValue={cfg.diaVencimiento} className="campo" /></label>
        <label className="etiqueta">Recargo después del vencimiento (%)<input name="recargo" type="number" min={0} max={100} defaultValue={cfg.recargoPct} className="campo" /></label>
        <label className="etiqueta">Recargo por pagar con Mercado Pago (%)<input name="recargo_mp" type="number" min={0} max={100} defaultValue={cfg.recargoMpPct} className="campo" /></label>
        <label className="etiqueta">Aviso mínimo para cancelar (horas)<input name="aviso" type="number" min={0} max={168} defaultValue={cfg.horasAviso} className="campo" /></label>
        <p className="rounded-xl bg-crema p-3 text-sm sm:col-span-3">Hoy queda así: {cfg.diasAviso ? `desde ${cfg.diasAviso === 7 ? "una semana" : `${cfg.diasAviso} días`} antes del día ${cfg.diaVencimiento}` : `el día ${cfg.diaVencimiento}`} la cuota impaga se muestra como alerta («vence el {cfg.diaVencimiento}»), sin recargo{cfg.diasAviso >= cfg.diaVencimiento ? " — para que el aviso arranque a fin del mes anterior, generá las cuotas del mes siguiente en Pagos antes del 1" : ""}. Desde el día {cfg.diaVencimiento + 1} se marca vencida y se suma el {cfg.recargoPct}%: el botón de Mercado Pago ya cobra con el recargo, y los links que se habían generado antes dejan de servir. Los precios son para transferencia o efectivo: con Mercado Pago se suma además el {cfg.recargoMpPct}% (así figura en los términos).</p>
        <p className="text-sm sm:col-span-2">Se actualizan solos la página pública, los términos y las cuotas y clases que se generen desde ahora.</p>
        <button className="btn-primario">Guardar valores</button>
      </FormAccion>
    </>
  );
}
