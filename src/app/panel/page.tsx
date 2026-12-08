import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { conceptoPago, formatoPesos, hora, hoyAR, OFFSET, periodoActual, recargoCuota, ZONA, estadoCuota } from "@/lib/reglas";
import { Estado } from "@/components/Estado";
import { Recordatorios } from "@/components/Recordatorios";
import { getConfig } from "@/lib/config";
import { getPerfil } from "@/lib/auth";
import { sumarDias } from "@/lib/agenda";
import { eventosGoogle } from "@/lib/google-calendar";
import { PedidosClase } from "@/components/PedidosClase";
import { BotonWhatsApp } from "@/components/BotonWhatsApp";
import { datosClase, getMensajesWpp } from "@/lib/whatsapp-datos";

export default async function Hoy() {
  await connection(); // la hora actual se calcula en cada visita
  const supabase = await createClient();
  const [cfg, perfil, mensajesWpp] = await Promise.all([getConfig(), getPerfil(), getMensajesWpp()]);
  const hoy = hoyAR();
  const manana = sumarDias(hoy, 1);
  const mes = periodoActual();
  const [{ data: clases }, { data: pagos }, { data: consultas }, { data: recordatorios }, { data: alumnos }, { data: cobrados }, { data: deManana }] = await Promise.all([
    supabase.from("lessons").select("*, profiles(full_name, plan, phone, acepta_whatsapp)").gte("starts_at", `${hoy}T00:00:00${OFFSET}`).lte("starts_at", `${hoy}T23:59:59${OFFSET}`)
      .in("status", ["reservada", "asistio", "perdida"]).order("starts_at"),
    supabase.from("payments").select("*, profiles(full_name)").in("status", ["pendiente", "en_revision"]).order("status").limit(6),
    supabase.from("consultations").select("*").eq("status", "nueva").order("created_at", { ascending: false }).limit(3),
    supabase.from("recordatorios").select("*, profiles(full_name)").eq("hecho", false).order("fecha", { nullsFirst: false }).order("created_at"),
    supabase.from("profiles").select("id, full_name").eq("role", "alumno").eq("active", true).order("full_name"),
    supabase.from("payments").select("amount, surcharge").eq("status", "pagado").gte("paid_at", `${mes}-01T00:00:00${OFFSET}`),
    supabase.from("lessons").select("id, starts_at, modality, zoom_join_url, profiles(full_name, phone, acepta_whatsapp)").eq("status", "reservada")
      .gte("starts_at", `${manana}T00:00:00${OFFSET}`).lte("starts_at", `${manana}T23:59:59${OFFSET}`).order("starts_at"),
  ]);
  const google = perfil?.profe_id ? await eventosGoogle(perfil.profe_id, hoy, hoy) : [];
  type ClaseManana = { id: string; starts_at: string; modality: string; zoom_join_url: string | null; profiles: { full_name: string; phone: string | null; acepta_whatsapp: boolean } | null };
  const recordarManana = ((deManana ?? []) as unknown as ClaseManana[]).filter((c) => c.profiles?.acepta_whatsapp !== false);
  const ingresos = (cobrados ?? []).reduce((t, p) => t + p.amount + p.surcharge, 0);
  const titulo = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide">{titulo}</p>
          <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl mt-1">Hola, {perfil?.full_name.split(" ")[0] || "Barbi"}</h1>
        </div>
        <Link data-tour="nueva-clase" href="/panel/agenda#nueva" className="btn-primario">+ Nueva clase</Link>
      </header>
      <PedidosClase />
      <section data-tour="resumen" className="grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {[["Clases hoy", clases?.length ?? 0], ["Pagos pendientes", pagos?.length ?? 0], ["Consultas nuevas", consultas?.length ?? 0]].map(([t, n]) => (
          <div key={t} className="tarjeta min-w-0 p-3.5 sm:p-5"><p className="text-xs leading-tight sm:text-sm">{t}</p><p className="mt-1 text-2xl font-bold sm:text-4xl">{n}</p></div>
        ))}
        {/* El monto ocupa todo el ancho en celular para que nunca se salga de la tarjeta */}
        <div className="col-span-3 min-w-0 rounded-2xl bg-menta p-3.5 sm:p-5 lg:col-span-1"><p className="text-xs sm:text-sm">Cobrado este mes</p><p className="mt-1 whitespace-nowrap text-[clamp(1.5rem,7vw,2.25rem)] font-bold lg:text-[clamp(1.5rem,2.4vw,2.25rem)]">{formatoPesos(ingresos)}</p></div>
      </section>
      <div className="flex flex-wrap items-start gap-6">
        {/* Columnas parejas: así no queda un hueco a la izquierda mientras la derecha obliga a bajar */}
        <div className="flex min-w-0 flex-[2_1_380px] flex-col gap-6">
        <section data-tour="agenda-hoy" className="tarjeta flex min-w-0 flex-col gap-3">
          <h2 className="font-serif font-normal text-2xl leading-tight sm:text-[28px]">Agenda de hoy</h2>
          {!clases?.length && <p>Hoy no tenés clases.</p>}
          {clases?.map((c) => (
            <div key={c.id} className="flex items-center gap-2 rounded-2xl bg-crema pr-2 text-ciruela hover:bg-arena">
            <Link href={`/panel/clases/${c.id}`} className="flex min-w-0 flex-1 items-center gap-4 px-4 py-3">
              <span className="w-14 shrink-0 text-lg font-bold">{hora(c.starts_at)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{c.profiles?.full_name}</span>
                <span className="block text-sm">{c.modality === "online" ? "Online" : "Presencial"}{c.nota ? ` · ${c.nota}` : ""}</span>
                {c.status !== "reservada" && <span className="mt-1 block sm:hidden"><Estado valor={c.status} /></span>}
              </span>
              {c.status !== "reservada" && <span className="hidden sm:block"><Estado valor={c.status} /></span>}
              <span aria-hidden="true" className="text-xl text-ciruela/40">›</span>
            </Link>
            {c.status === "reservada" && c.profiles?.phone && (
              <BotonWhatsApp texto="" telefono={c.profiles.phone} nombre={c.profiles.full_name} acepta={c.profiles.acepta_whatsapp}
                datos={datosClase(c)} mensajes={mensajesWpp} preferido={c.modality === "online" ? "Clase online (con link)" : "Recordatorio de clase"}
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white hover:bg-[#1ebe5b]" />
            )}
            {c.zoom_meeting_id && c.status === "reservada" && (
              <a href={`/panel/clases/${c.id}/zoom`} target="_blank" rel="noreferrer" className="shrink-0 rounded-full bg-petroleo px-3 py-1.5 text-sm font-bold text-white hover:bg-[#1f5654]">Zoom</a>
            )}
            </div>
          ))}
          {google.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-arena pt-3">
              <p className="text-sm font-bold">También hoy, en tu Google Calendar</p>
              {google.map((e) => (
                <p key={e.id} className="flex gap-3 text-sm">
                  <span className="w-14 shrink-0 font-bold">{e.todoElDia ? "Todo el día" : hora(new Date(e.inicio))}</span>
                  <span className="min-w-0 truncate">{e.titulo}{e.todoElDia ? "" : ` · hasta las ${hora(new Date(e.fin))}`}</span>
                </p>
              ))}
            </div>
          )}
          <p className="text-[13px]">Tocá una clase para marcar asistencia, moverla o cancelarla.</p>
        </section>
        {recordarManana.length > 0 && (
          <section className="tarjeta flex flex-col gap-3">
            <h2 className="font-serif font-normal text-2xl leading-tight sm:text-[28px]">Recordatorios para mañana</h2>
            <p className="text-sm">Mandales el recordatorio de su clase por WhatsApp: se abre el chat con el mensaje listo.</p>
            {recordarManana.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 border-t border-arena pt-3">
                <span className="min-w-0"><strong className="mr-2">{hora(c.starts_at)}</strong><span className="truncate">{c.profiles?.full_name}</span></span>
                {c.profiles?.phone
                  ? <BotonWhatsApp texto="Recordar" telefono={c.profiles.phone} nombre={c.profiles.full_name} datos={datosClase(c)} mensajes={mensajesWpp}
                      preferido={c.modality === "online" ? "Clase online (con link)" : "Recordatorio de clase"} />
                  : <span className="text-xs text-ciruela/60">Sin WhatsApp</span>}
              </div>
            ))}
          </section>
        )}
        <Recordatorios items={recordatorios ?? []} alumnos={alumnos ?? []} />
        </div>
        <div className="flex flex-[1_1_280px] flex-col gap-6">
          <section data-tour="cobros" className="tarjeta flex flex-col gap-3.5">
            <h2 className="font-serif font-normal text-2xl leading-tight sm:text-[28px]">Pagos por cobrar</h2>
            {!pagos?.length && <p className="text-sm">Todo al día.</p>}
            {pagos?.map((p) => (
              <Link key={p.id} href="/panel/pagos?f=pendientes" className="flex items-center justify-between gap-3 text-ciruela">
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.profiles?.full_name}</span>
                  <span className="block truncate text-[13px]">{conceptoPago(p)}
                    {p.status === "pendiente" && p.kind === "mensual" && estadoCuota(p.period, cfg) === "vencida" && <span className="ml-1.5 chip bg-[#FBE3C8]">vencida</span>}
                    {p.status === "pendiente" && p.kind === "mensual" && estadoCuota(p.period, cfg) === "aviso" && <span className="ml-1.5 chip bg-menta">vence el {cfg.diaVencimiento}</span>}
                  </span>
                </span>
                <span className="shrink-0 font-bold">{formatoPesos(p.amount + (p.status === "pendiente" && p.kind === "mensual" && p.period && p.aplica_recargo !== false ? recargoCuota(p.amount, p.period, cfg) : p.surcharge))}</span>
              </Link>
            ))}
            <Link href="/panel/pagos" className="text-sm font-bold">Ver todos →</Link>
          </section>
          <section className="flex flex-col gap-3 rounded-2xl bg-lila-suave p-6">
            <h2 className="font-serif font-normal text-2xl leading-tight sm:text-[28px]">Consultas nuevas</h2>
            {!consultas?.length && <p className="text-sm">No hay consultas nuevas.</p>}
            {consultas?.map((c) => <p key={c.id}><strong>{c.name}</strong> · {c.message?.slice(0, 60) || c.modality}</p>)}
            <Link href="/panel/consultas" className="font-bold">Ver consultas →</Link>
          </section>
        </div>
      </div>
    </>
  );
}
