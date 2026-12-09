import { connection } from "next/server";
import { FormDatos } from "@/components/FormDatos";
import { CAMPOS, SECCIONES, cantidadCompletos, mostrarValor } from "@/lib/datos-alumno";
import { CampoHora } from "@/components/CampoHora";
import { BotonWhatsApp } from "@/components/BotonWhatsApp";
import { datosClase, datosPago, getMensajesWpp } from "@/lib/whatsapp-datos";
import { getConfig } from "@/lib/config";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { conceptoPago, fechaHora, formatoPesos, horarioFijo, hoyAR, msAhora, NOMBRE_PLAN, periodoActual, type HorarioFijo, type Plan } from "@/lib/reglas";

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
import { FormAccion } from "@/components/FormAccion";
import { Modal } from "@/components/Modal";
import { Estado } from "@/components/Estado";
import { Recordatorios } from "@/components/Recordatorios";
import { estadoAlumno, PuntoEstado } from "@/components/PuntoEstado";
import { guardarDatosAlumno, agregarHorarioAlumno, agregarNota, comentarGrabacion, guardarAlumno, invitarAlumno, pausarAlumno, quitarHorarioAlumno, quitarPausa } from "@/app/actions/admin";

export default async function Ficha({ params }: PageProps<"/panel/alumnos/[id]">) {
  await connection(); // la hora actual se calcula en cada visita
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: a }, { data: clases }, { data: pagos }, { data: notas }, { data: grabaciones }, { data: material }, { data: recordatorios }] = await Promise.all([
    supabase.from("profiles").select("*, student_slots(*), pausas(*)").eq("id", id).single(),
    supabase.from("lessons").select("*").eq("student_id", id).lte("starts_at", new Date(Date.parse(hoyAR()) + 14 * 86_400_000).toISOString()).order("starts_at", { ascending: false }).limit(12),
    supabase.from("payments").select("*").eq("student_id", id).neq("status", "anulado").order("created_at", { ascending: false }).limit(8),
    supabase.from("lesson_notes").select("*").eq("student_id", id).order("created_at", { ascending: false }).limit(10),
    supabase.from("recordings").select("*").eq("student_id", id).order("created_at", { ascending: false }).limit(5),
    supabase.from("material_assignments").select("materials(title)").eq("student_id", id),
    supabase.from("recordatorios").select("*").eq("student_id", id).order("hecho").order("created_at", { ascending: false }).limit(10),
  ]);
  if (!a) notFound();
  const mes = periodoActual();
  const reprogMes = (clases ?? []).filter((c) => ["reprogramada", "cancelada", "perdida"].includes(c.status) && c.cancelled_at?.startsWith(mes)).length;
  const debe = (pagos ?? []).filter((p) => p.status === "pendiente").length;
  const [mensajesWpp, cfg] = await Promise.all([getMensajesWpp(), getConfig()]);
  const proxima = [...(clases ?? [])].reverse().find((c) => c.status === "reservada" && Date.parse(c.starts_at) > msAhora());
  const pendientes = (pagos ?? []).filter((p) => p.status === "pendiente");
  const cuota = pendientes.find((p) => p.kind === "mensual");
  const totalDeuda = pendientes.reduce((t, p) => t + p.amount, 0);
  const datosWpp = { ...datosClase(proxima), ...datosPago(cuota, cfg.diaVencimiento), ...(pendientes.length > 1 ? { deuda: formatoPesos(totalDeuda) } : {}) };
  const admin = createAdminClient();
  const audios = await Promise.all((grabaciones ?? []).map(async (g) => ({ ...g, url: (await admin.storage.from("grabaciones").createSignedUrl(g.file_path, 3600)).data?.signedUrl })));

  return (
    <>
      <Link href="/panel/alumnos" className="text-sm">← Alumnos</Link>
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-lila font-serif text-2xl text-white sm:size-[72px] sm:text-3xl">{a.full_name.charAt(0)}</span>
          <div>
            <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">{a.full_name}</h1>
            <PuntoEstado estado={estadoAlumno(a, hoyAR())} conTexto />
            <p className="break-words text-sm">{a.email ?? "Sin mail"}{a.phone ? ` · ${a.phone}` : ""}{a.notes ? ` · ${a.notes}` : ""}</p>
            {(a.pagador || a.credito > 0) && (
              <p className="mt-1 flex flex-wrap gap-2 text-sm">
                {a.pagador && <span className="chip bg-menta">Paga: {a.pagador}</span>}
                {a.credito > 0 && <span className="chip bg-lila-suave">Saldo a favor: {formatoPesos(a.credito)}</span>}
              </p>
            )}
          </div>
        </div>
        <BotonWhatsApp telefono={a.phone} nombre={a.full_name} acepta={a.acepta_whatsapp} datos={datosWpp} mensajes={mensajesWpp} />
      </header>
      {/* Resumen: tarjetitas chicas, todas de la misma altura y sin formularios adentro */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="tarjeta p-4"><p className="text-[13px]">Plan</p><p className="mt-1 font-bold">{NOMBRE_PLAN[a.plan as Plan]}</p></div>
        <div className="tarjeta p-4"><p className="text-[13px]">Horario fijo</p><p className="mt-1 font-bold first-letter:uppercase">{horarioFijo(a.student_slots)} · {a.modality}</p></div>
        <div className={`rounded-2xl p-4 ${debe ? "bg-lila-suave" : "bg-white"}`}><p className="text-[13px]">Pagos pendientes</p><p className="mt-1 font-bold">{debe}</p></div>
        <div className={`rounded-2xl p-4 ${reprogMes >= 3 ? "bg-lila-suave" : "bg-white"}`}><p className="text-[13px]">Cancelaciones del mes</p><p className="mt-1 font-bold">{reprogMes}</p></div>
        <div className="col-span-2 flex flex-col gap-2 rounded-2xl bg-menta p-4 sm:col-span-1">
          <p className="text-[13px]">Cuenta</p>
          <p className="font-bold leading-snug">{a.tyc_accepted_at ? `Activa desde el ${new Date(a.tyc_accepted_at).toLocaleDateString("es-AR")}` : a.acceso_token ? `Acceso enviado${a.acceso_vence && Date.parse(a.acceso_vence) < msAhora() ? " (venció)" : ""}` : a.user_id ? "Invitado, falta que entre" : "Sin acceso a la app"}</p>
          {a.role === "alumno" && (
            <Modal titulo={a.tyc_accepted_at ? "Link para cambiar la contraseña" : "Dar acceso a la app"} subtitulo={a.full_name}
              boton={a.tyc_accepted_at ? "Mandar link de contraseña" : a.acceso_token || a.user_id ? "Volver a mandar acceso" : "Dar acceso a la app"}
              botonClassName={`mt-auto w-full rounded-xl px-3 py-2 text-sm font-bold ${a.tyc_accepted_at ? "text-petroleo underline" : "bg-petroleo text-white hover:brightness-110"}`}>
              <FormAccion action={invitarAlumno} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={a.id} />
                <label className="etiqueta">Su mail<input name="email" type="email" defaultValue={a.email ?? ""} required className="campo" placeholder="nombre@mail.com" /></label>
                <p className="text-sm text-ciruela/75">Le llega un mail con un botón para entrar y crear su contraseña. El link sirve 7 días, hasta que termine de crear su cuenta. Después también te aparece para mandárselo por WhatsApp.</p>
                <button className="btn-primario">{a.tyc_accepted_at ? "Mandar link" : "Mandar acceso"}</button>
              </FormAccion>
            </Modal>
          )}
        </div>
      </section>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex flex-[2_1_420px] flex-col gap-6">
          <div className="grid gap-6 md:grid-cols-2">
            <section className="tarjeta flex flex-col gap-3">
              <h2 className="font-serif text-xl sm:text-2xl">Horarios fijos</h2>
              {!a.student_slots?.length && <p className="text-sm">Sin horario fijo: sus clases las agendás vos.</p>}
              {[...(a.student_slots ?? [])].sort((x: HorarioFijo, y: HorarioFijo) => x.weekday - y.weekday).map((h: HorarioFijo) => (
                <form key={h.id} action={quitarHorarioAlumno} className="flex items-center justify-between gap-2 rounded-xl bg-crema px-3 py-2">
                  <input type="hidden" name="id" value={h.id} />
                  <span className="text-sm font-bold">{horarioFijo([h])}</span>
                  <button className="text-sm underline">Quitar</button>
                </form>
              ))}
              <FormAccion action={agregarHorarioAlumno} className="group grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] items-end gap-2">
                <input type="hidden" name="id" value={a.id} />
                <label className="etiqueta col-span-full">Día
                  <select name="dia" defaultValue="" required className="campo"><option value="" disabled>Elegí el día</option>{DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
                </label>
                <label className="etiqueta">Desde<CampoHora name="hora" required /></label>
                <label className="etiqueta">Hasta <span className="text-xs font-normal">(vacío = 1 h)</span><CampoHora name="hasta" /></label>
                <label className="col-span-full flex items-center gap-2 text-sm"><input type="checkbox" name="quincenal" className="size-5 accent-petroleo" /> Cada 15 días</label>
                <label className="etiqueta col-span-full hidden group-has-[input[name=quincenal]:checked]:flex">Primera clase<input type="date" name="desde" className="campo" /></label>
                <button className="btn-secundario col-span-full">＋ Agregar horario</button>
              </FormAccion>
            </section>
            <section className="tarjeta flex flex-col gap-3">
              <h2 className="font-serif text-xl sm:text-2xl">Inactividad</h2>
              <p className="text-sm">Si no viene por un tiempo (descanso, vacaciones, no viene este mes). Podés poner solo «desde» si no sabés cuándo vuelve. Sus clases de esos días se liberan y no se le cobra cuota del mes entero inactivo.</p>
              {(a.pausas ?? []).filter((p: { hasta: string | null }) => !p.hasta || p.hasta >= hoyAR()).map((p: { id: string; desde: string; hasta: string | null; motivo: string }) => (
                <form key={p.id} action={quitarPausa} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lila-suave px-3 py-2">
                  <input type="hidden" name="id" value={p.id} />
                  <span className="text-sm"><strong>{p.motivo}</strong> · desde el {p.desde.slice(8)}/{p.desde.slice(5, 7)}{p.hasta ? ` al ${p.hasta.slice(8)}/${p.hasta.slice(5, 7)}` : ", sin fecha de vuelta"}</span>
                  <button className="text-sm underline">Reactivar</button>
                </form>
              ))}
              <FormAccion action={pausarAlumno} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-end gap-2">
                <input type="hidden" name="id" value={a.id} />
                <label className="etiqueta col-span-full">Motivo
                  <select name="motivo" className="campo">
                    <option>Descanso</option><option>Vacaciones</option><option>No viene este mes</option><option>Otro</option>
                  </select>
                </label>
                <label className="etiqueta">Desde<input type="date" name="desde" required defaultValue={hoyAR()} className="campo min-w-0" /></label>
                <label className="etiqueta">Hasta <span className="text-xs font-normal">(opcional)</span><input type="date" name="hasta" className="campo min-w-0" /></label>
                <button className="btn-secundario col-span-full">Marcar inactivo</button>
              </FormAccion>
            </section>
          </div>
          <section className="tarjeta flex flex-col gap-3">
            <h2 className="font-serif text-xl sm:text-2xl">Notas de clase <span className="font-sans text-[13px]">· solo las ves vos</span></h2>
            {notas?.map((n) => <p key={n.id} className="rounded-xl bg-crema p-3 text-sm"><strong>{new Date(n.created_at).toLocaleDateString("es-AR")}</strong> · {n.body}</p>)}
            <FormAccion action={agregarNota} className="flex flex-col gap-2">
              <input type="hidden" name="id" value={a.id} />
              <textarea name="nota" rows={2} className="campo" placeholder="Qué trabajaron, qué tiene que practicar..." />
              <button className="btn-secundario self-end">Guardar nota</button>
            </FormAccion>
          </section>
          <section className="tarjeta flex flex-col">
            <h2 className="titulo mb-2 text-2xl">Clases</h2>
            {clases?.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-arena py-2.5">
                <span className="text-sm first-letter:uppercase">{fechaHora(c.starts_at)}{c.origen === "reprogramada" ? " · reprogramada" : ""}{c.nota ? ` · ${c.nota}` : ""}</span><Estado valor={c.status} />
              </div>
            ))}
          </section>
          <FormAccion action={guardarAlumno} className="tarjeta grid gap-3 sm:grid-cols-2">
            <h2 className="titulo text-2xl sm:col-span-2">Editar ficha</h2>
            <input type="hidden" name="id" value={a.id} />
            <label className="etiqueta">Nombre<input name="nombre" defaultValue={a.full_name} className="campo" /></label>
            <label className="etiqueta">Mail<input name="email" type="email" defaultValue={a.email ?? ""} className="campo" /></label>
            <label className="etiqueta">WhatsApp<input name="telefono" defaultValue={a.phone ?? ""} className="campo" /></label>
            <label className="etiqueta">Plan
              <select name="plan" defaultValue={a.plan} className="campo">{Object.entries(NOMBRE_PLAN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <label className="etiqueta">Modalidad
              <select name="modalidad" defaultValue={a.modality} className="campo"><option value="presencial">Presencial</option><option value="online">Online</option></select>
            </label>
            <label className="etiqueta">Quién paga (si no es el alumno)<input name="pagador" defaultValue={a.pagador ?? ""} placeholder="Ej. Lisa (mamá)" className="campo" /></label>
            <label className="etiqueta">Saldo a favor ($)<input name="credito" inputMode="numeric" defaultValue={a.credito ?? 0} className="campo" /></label>
            <label className="etiqueta sm:col-span-2">Notas<input name="notas" defaultValue={a.notes ?? ""} className="campo" /></label>
            <label className="flex items-center gap-2"><input type="checkbox" name="activo" defaultChecked={a.active} className="size-5 accent-petroleo" /> Alumno activo</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="acepta_whatsapp" defaultChecked={a.acepta_whatsapp} className="size-5 accent-petroleo" /> Acepta recordatorios por WhatsApp</label>
            <button className="btn-primario sm:col-span-2">Guardar</button>
          </FormAccion>
        </div>
        <div className="flex flex-[1_1_280px] flex-col gap-6">
          <Recordatorios items={recordatorios ?? []} alumnoFijo={a.id} />
          <section className="tarjeta flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-serif text-xl sm:text-2xl">Pagos</h2><Link href={`/panel/pagos?alumno=${a.id}`} className="text-sm font-bold">Ver y corregir →</Link></div>
            {pagos?.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span>{conceptoPago(p)} · {formatoPesos(p.amount + p.surcharge)}</span><Estado valor={p.status} />
              </div>
            ))}
          </section>
          <section className="tarjeta flex flex-col gap-2">
            <div className="flex items-center justify-between"><h2 className="font-serif text-xl sm:text-2xl">Material</h2><Link href="/panel/material" className="text-sm font-bold">+ Asignar</Link></div>
            {material?.map((m, i) => <p key={i} className="text-sm">{(m.materials as unknown as { title: string })?.title}</p>)}
          </section>
          <section className="flex flex-col gap-3 rounded-2xl bg-menta p-6">
            <h2 className="font-serif text-xl sm:text-2xl">Grabaciones</h2>
            {!audios.length && <p className="text-sm">Todavía no subió audios.</p>}
            {audios.map((g) => (
              <div key={g.id} className="flex flex-col gap-2">
                <p className="text-sm font-bold">{g.title || "Grabación"} · {new Date(g.created_at).toLocaleDateString("es-AR")}</p>
                {g.url && <audio controls src={g.url} className="w-full" />}
                <FormAccion action={comentarGrabacion} className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={g.id} />
                  <textarea name="comentario" rows={2} defaultValue={g.comment ?? ""} className="campo" placeholder="Tu devolución" />
                  <button className="btn-secundario self-end bg-white">Enviar comentario</button>
                </FormAccion>
              </div>
            ))}
          </section>
        </div>
      </div>
      <section className="tarjeta flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl sm:text-2xl">Datos del alumno</h2>
          <span className="text-sm">{cantidadCompletos(a.datos ?? {})} de {CAMPOS.length} completos{a.datos_actualizados_at ? ` · actualizado el ${new Date(a.datos_actualizados_at).toLocaleDateString("es-AR")}` : ""}</span>
        </div>
        {cantidadCompletos(a.datos ?? {}) === 0 && <p className="text-sm">Todavía no completó sus datos. {a.user_id ? "Los puede completar en «Mis datos» de su app." : "Como no usa la app, completalos vos acá abajo."}</p>}
        {/* Cajitas en columnas tipo "muro": cada una ocupa solo su alto, sin huecos */}
        <div style={{ columnWidth: "17rem", columnGap: "0.75rem" }}>
          {SECCIONES.map((s) => {
            const llenos = s.campos.filter((c) => mostrarValor(c, a.datos?.[c.clave]));
            return llenos.length ? (
              <details key={s.titulo} open style={{ breakInside: "avoid", marginBottom: "0.75rem" }} className="group/sec inline-block w-full rounded-xl bg-crema px-3 py-2.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-petroleo [&::-webkit-details-marker]:hidden">
                  {s.titulo}<svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 transition-transform group-open/sec:rotate-180"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </summary>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                  {llenos.map((c) => (
                    <div key={c.clave} className={`min-w-0 ${c.tipo === "largo" || c.tipo === "franjas" ? "col-span-2" : ""}`}>
                      <dt className="text-[11px] leading-tight text-ciruela/60">{c.corto ?? c.pregunta}</dt>
                      <dd className="break-words text-[13px] font-bold leading-snug">{mostrarValor(c, a.datos[c.clave])}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ) : null;
          })}
        </div>
        <details className="rounded-2xl border border-arena p-3">
          <summary className="cursor-pointer font-bold text-petroleo">Completar o corregir sus datos</summary>
          <div className="mt-3"><FormDatos datos={a.datos ?? {}} accion={guardarDatosAlumno} alumnoId={a.id} textoBoton="Guardar datos" compacto /></div>
        </details>
      </section>
    </>
  );
}
