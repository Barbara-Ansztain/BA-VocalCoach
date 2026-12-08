import { connection } from "next/server";
import Link from "next/link";
import { requireAlumno } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { avisoATiempo, haceHoras, fechaHora, formatoPesos, msAhora, NOMBRE_PLAN, recargoCuota, textoDuracion, estadoCuota } from "@/lib/reglas";
import { cancelar, pasarAVirtual, reservar, retirarPedido } from "@/app/actions/alumno";
import { horariosLiberados } from "@/lib/liberados";
import { FormAccion } from "@/components/FormAccion";
import { getConfig } from "@/lib/config";
import { cantidadCompletos } from "@/lib/datos-alumno";

export default async function InicioAlumno({ searchParams }: PageProps<"/alumno">) {
  await connection(); // la hora actual se calcula en cada visita
  const alumno = await requireAlumno();
  const sp = await searchParams;
  const supabase = await createClient();
  const cfg = await getConfig();
  const [{ data: clases }, { data: pendientes }, { data: grabaciones }, liberados, { data: pedidos }] = await Promise.all([
    supabase.from("lessons").select("*").eq("status", "reservada").gte("starts_at", haceHoras(1)).order("starts_at").limit(5),
    supabase.from("payments").select("*").in("status", ["pendiente", "en_revision"]).order("created_at"),
    supabase.from("recordings").select("id, commented_at").not("comment", "is", null).order("commented_at", { ascending: false }).limit(1),
    horariosLiberados(),
    supabase.from("solicitudes").select("id, starts_at, tipo, estado, motivo, decided_at").eq("student_id", alumno.id)
      .or(`estado.eq.pendiente,and(estado.eq.rechazada,decided_at.gte.${new Date(msAhora() - 3 * 86_400_000).toISOString()})`).gte("starts_at", new Date().toISOString()).order("starts_at"),
  ]);
  const [proxima, ...siguientes] = clases ?? [];
  const deuda = (pendientes ?? []).filter((p) => p.status === "pendiente")
    .reduce((t, p) => t + p.amount + (p.kind === "mensual" && p.period && p.aplica_recargo !== false ? recargoCuota(p.amount, p.period, cfg) : 0), 0);

  // Cuota del mes impaga que ya está en período de alerta (o vencida)
  const cuotaAlerta = (pendientes ?? []).filter((p) => p.status === "pendiente" && p.kind === "mensual")
    .map((p) => ({ p, estado: estadoCuota(p.period, cfg) })).find((x) => x.estado !== "normal");
  return (
    <>
      <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">Hola, {alumno.full_name.split(" ")[0]}</h1>
      {cuotaAlerta && (
        <Link href="/alumno/pagos" className={`flex items-center justify-between gap-3 rounded-2xl p-4 ${cuotaAlerta.estado === "vencida" ? "bg-[#FBE3C8]" : "bg-menta"}`}>
          <span>
            <strong className="block">{cuotaAlerta.estado === "vencida" ? "Tu cuota está vencida" : `Tu cuota vence el día ${cfg.diaVencimiento}`}</strong>
            <span className="text-sm">{cuotaAlerta.estado === "vencida"
              ? `Ahora es ${formatoPesos(cuotaAlerta.p.amount + (cuotaAlerta.p.aplica_recargo !== false ? recargoCuota(cuotaAlerta.p.amount, cuotaAlerta.p.period!, cfg) : 0))} (incluye el ${cfg.recargoPct}% de recargo). Tocá para pagar.`
              : `Pagala hasta el ${cfg.diaVencimiento} y evitás el ${cfg.recargoPct}% de recargo. Tocá para pagar.`}</span>
          </span>
          <span aria-hidden="true" className="text-xl">›</span>
        </Link>
      )}
      {cantidadCompletos(alumno.datos ?? {}) === 0 && (
        <Link href="/alumno/datos" className="flex items-center justify-between gap-3 rounded-2xl bg-lila-suave p-4">
          <span><strong className="block">Completá tus datos</strong><span className="text-sm">Contacto de emergencia, cuándo podés recuperar clases y más. Solo los ve Barbi.</span></span>
          <span aria-hidden="true" className="text-xl">›</span>
        </Link>
      )}
      {liberados.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border-2 border-petroleo bg-white p-4 sm:p-5">
          <p className="flex items-center gap-2 font-bold"><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-petroleo opacity-60" /><span className="relative inline-flex size-2.5 rounded-full bg-petroleo" /></span>
            {liberados.length === 1 ? "¡Se liberó un horario!" : `¡Se liberaron ${liberados.length} horarios!`}</p>
          <p className="text-sm">Alguien canceló su clase. Si querés sumar una o recuperar, pedilo: Barbi elige y te confirma por mail.</p>
          <div className="flex flex-wrap gap-2">
            {liberados.slice(0, 4).map((h) => (
              <FormAccion key={h} action={reservar} className="flex flex-col gap-1">
                <input type="hidden" name="inicio" value={h} />
                <button className="btn-secundario px-4 py-2.5 text-sm first-letter:uppercase">{fechaHora(h)}</button>
              </FormAccion>
            ))}
          </div>
          {liberados.length > 4 && <Link href="/alumno/reservar" className="text-sm font-bold">Ver todos →</Link>}
        </section>
      )}
      {sp.pedido && <p className="rounded-xl bg-menta p-3 text-sm">¡Pedido enviado! Barbi lo confirma y te llega un mail. Mientras, lo ves abajo como «Esperando confirmación».</p>}
      {(pedidos ?? []).length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl bg-white p-4 sm:p-5">
          <h2 className="font-bold">Tus pedidos</h2>
          {(pedidos ?? []).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-crema px-3 py-2.5 text-sm">
              <span className="min-w-0">
                <strong className="first-letter:uppercase">{fechaHora(p.starts_at)}</strong>
                <span className="block text-ciruela/70">{p.tipo === "reprogramacion" ? "Cambio de clase" : "Clase nueva"}{p.estado === "rechazada" && p.motivo ? ` · ${p.motivo}` : ""}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className={`chip ${p.estado === "pendiente" ? "bg-[#FBE3C8]" : "bg-arena"}`}>{p.estado === "pendiente" ? "Esperando confirmación" : "No se pudo"}</span>
                {p.estado === "pendiente" && <form action={retirarPedido}><input type="hidden" name="id" value={p.id} /><button className="underline">Retirar</button></form>}
              </span>
            </div>
          ))}
        </section>
      )}
      {sp.reservada && <p className="rounded-xl bg-menta p-3 text-sm">¡Clase reservada! Te mandamos un mail con los detalles.</p>}
      {sp.reprogramada && <p className="rounded-xl bg-menta p-3 text-sm">¡Clase reprogramada! Te mandamos un mail con el nuevo horario.</p>}
      {sp.virtual && <p className="rounded-xl bg-menta p-3 text-sm">¡Listo! Tu clase pasó a ser virtual. Te mandamos el link de Zoom por mail.</p>}

      {proxima ? (
        <section data-tour="proxima" className="flex flex-col gap-3 rounded-3xl bg-ciruela p-6 text-crema">
          <p className="text-xs uppercase tracking-[1.5px] text-menta">Próxima clase</p>
          <p className="titulo text-3xl first-letter:uppercase">{fechaHora(proxima.starts_at)}</p>
          <p className="text-sm">{proxima.modality === "online" ? "Online" : "Presencial · Palermo"} · {textoDuracion(proxima.duration_min)}{proxima.origen === "reprogramada" ? " · Reprogramada" : ""}</p>
          <div className="mt-1 flex flex-wrap gap-2.5">
            {proxima.zoom_join_url && <a href={proxima.zoom_join_url} target="_blank" rel="noreferrer" className="btn flex-1 bg-menta text-ciruela">Entrar a Zoom</a>}
            {avisoATiempo(proxima.starts_at, cfg) && (
              <Link data-tour="reprogramar" href={`/alumno/reservar?reprogramar=${proxima.id}`} className="btn flex-1 border-[1.5px] border-menta font-normal">Reprogramar</Link>
            )}
          </div>
          {proxima.modality === "presencial" && (
            <form action={pasarAVirtual} data-tour="virtual" className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 p-3">
              <input type="hidden" name="id" value={proxima.id} />
              <p className="flex-[1_1_200px] text-sm"><span className="chip mr-2 bg-lila text-white">¿Te vas de vacaciones?</span>Si podés, tomala virtual y no la perdés.</p>
              <button className="btn bg-white px-4 py-2 text-sm text-ciruela">Tomarla virtual</button>
            </form>
          )}
          <form action={cancelar} className="text-xs text-[#E6DCEE]">
            <input type="hidden" name="id" value={proxima.id} />
            {avisoATiempo(proxima.starts_at, cfg)
              ? <>Podés reprogramar o <button className="underline">cancelar</button> hasta {cfg.horasAviso} h antes.</>
              : <>Falta menos de {cfg.horasAviso} h: si no podés venir, <button className="underline">avisá igual</button>. La clase se considera dada.</>}
          </form>
        </section>
      ) : (
        <section className="tarjeta flex flex-col items-start gap-3">
          <p>No tenés clases reservadas.</p>
          <Link href="/alumno/reservar" className="btn-primario">Reservar una clase</Link>
        </section>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <section data-tour="pagos" className="tarjeta flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Pagos</h2>
            <span className="chip bg-lila-suave">{NOMBRE_PLAN[alumno.plan]}</span>
          </div>
          {deuda > 0
            ? <p>Tenés {formatoPesos(deuda)} pendientes.</p>
            : (pendientes ?? []).length ? <p>Tu comprobante está en revisión.</p> : <p>Estás al día.</p>}
          <Link href="/alumno/pagos" className="btn-primario">Ver pagos</Link>
        </section>
        <section data-tour="grabaciones" className="flex flex-col gap-3 rounded-2xl bg-menta p-6">
          <h2 className="text-lg font-bold">Grabaciones</h2>
          <p className="text-sm">{grabaciones?.length ? "Tenés un comentario nuevo de Barbi." : "Subí un audio y Barbi te devuelve comentarios."}</p>
          <Link href="/alumno/grabaciones" className="font-bold text-petroleo">Ir a grabaciones →</Link>
        </section>
      </div>

      {siguientes.length > 0 && (
        <section className="tarjeta flex flex-col gap-2">
          <h2 className="text-lg font-bold">Próximas clases</h2>
          {siguientes.map((c) => <p key={c.id} className="first-letter:uppercase">{fechaHora(c.starts_at)}</p>)}
        </section>
      )}
    </>
  );
}
