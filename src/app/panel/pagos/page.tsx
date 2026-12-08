import { connection } from "next/server";
import { BotonWhatsApp } from "@/components/BotonWhatsApp";
import { datosPago, getMensajesWpp } from "@/lib/whatsapp-datos";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { conceptoPago, formatoPesos, periodoActual, recargoCuota } from "@/lib/reglas";
import { FormAccion } from "@/components/FormAccion";
import { Modal } from "@/components/Modal";
import { Estado } from "@/components/Estado";
import { getConfig } from "@/lib/config";
import { adjuntarComprobante, corregirPago, cargarExtra, confirmarPago, generarCuotas, rechazarComprobante, registrarPago } from "@/app/actions/admin";

const FILTROS = [["todos", "Todos"], ["pendientes", "Pendientes"], ["mensual", "Mensuales"], ["suelta", "Clases sueltas"], ["extra", "Extras"]];

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const METODO: Record<string, string> = { mercadopago: "Mercado Pago", transferencia: "Transferencia", efectivo: "Efectivo" };

export default async function Pagos({ searchParams }: PageProps<"/panel/pagos">) {
  await connection(); // la hora actual se calcula en cada visita
  const sp = await searchParams;
  const filtro = typeof sp.f === "string" ? sp.f : "todos";
  const mes = periodoActual();
  const mesSiguiente = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 1)).toISOString().slice(0, 7);
  // Se ve un mes por vez: el actual, o uno anterior elegido en «Meses anteriores»
  const mesVista = typeof sp.mes === "string" && /^\d{4}-\d{2}$/.test(sp.mes) && sp.mes <= mesSiguiente ? sp.mes : mes;
  const esActual = mesVista === mes;
  const soloAlumno = typeof sp.alumno === "string" && /^[0-9a-f-]{36}$/i.test(sp.alumno) ? sp.alumno : null;
  const supabase = await createClient();
  const [cfg, mensajesWpp] = await Promise.all([getConfig(), getMensajesWpp()]);
  const SELECT = "*, profiles(full_name, plan, phone, acepta_whatsapp)";
  let q = supabase.from("payments").select(SELECT).neq("status", "anulado").order("created_at", { ascending: false }).limit(400);
  if (soloAlumno) q = q.eq("student_id", soloAlumno); // la ficha muestra toda su historia
  else q = q.eq("mes", mesVista);
  if (filtro === "pendientes") q = q.in("status", ["pendiente", "en_revision"]);
  if (filtro === "mensual" || filtro === "suelta" || filtro === "extra") q = q.eq("kind", filtro);
  const [{ data: pagos }, { data: viejasDeudas }, { data: resumenMeses }, { data: alumnos }] = await Promise.all([
    q,
    // En el mes actual también se ven las deudas que quedaron de meses anteriores
    esActual && !soloAlumno && filtro !== "suelta" && filtro !== "extra" && filtro !== "mensual"
      ? supabase.from("payments").select(SELECT).lt("mes", mes).in("status", ["pendiente", "en_revision"]).order("mes")
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("payments").select("mes, status, amount, surcharge").neq("status", "anulado").lt("mes", mes).limit(5000),
    supabase.from("profiles").select("id, full_name, pagador").eq("role", "alumno").order("full_name"),
  ]);
  const total = (p: { amount: number; surcharge: number; status: string; kind: string; period: string | null; aplica_recargo: boolean }) =>
    p.amount + (p.status === "pendiente" && p.kind === "mensual" && p.period && p.aplica_recargo !== false ? recargoCuota(p.amount, p.period, cfg) : p.surcharge);
  const delMes = pagos ?? [];
  const cobrado = delMes.filter((p) => p.status === "pagado").reduce((t, p) => t + total(p), 0);
  const porCobrar = [...delMes, ...(viejasDeudas ?? [])].filter((p) => p.status !== "pagado").reduce((t, p) => t + total(p), 0);
  const aRevisar = [...delMes, ...(viejasDeudas ?? [])].filter((p) => p.status === "en_revision").length;
  const admin = createAdminClient();
  const lista = await Promise.all([...(viejasDeudas ?? []), ...delMes].map(async (p) => ({
    ...p, comprobante: p.receipt_path ? (await admin.storage.from("comprobantes").createSignedUrl(p.receipt_path, 3600)).data?.signedUrl : null,
  })));
  // Carpetas de meses anteriores, con lo cobrado y lo que quedó pendiente
  const carpetas = [...Map.groupBy(resumenMeses ?? [], (p) => p.mes as string)].sort(([x], [y]) => y.localeCompare(x)).map(([m, ps]) => ({
    mes: m, cobrado: ps.filter((p) => p.status === "pagado").reduce((t, p) => t + p.amount + p.surcharge, 0),
    pendientes: ps.filter((p) => p.status !== "pagado").length, cantidad: ps.length,
  }));
  const nombreMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  const enlace = (extra: Record<string, string>) => `?${new URLSearchParams({ ...(mesVista !== mes ? { mes: mesVista } : {}), ...(soloAlumno ? { alumno: soloAlumno } : {}), ...extra })}`;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm uppercase tracking-wide">Pagos{esActual ? " · mes actual" : " · archivo"}</p><h1 className="font-serif font-normal text-3xl leading-tight first-letter:uppercase sm:text-4xl lg:text-5xl mt-1">{soloAlumno ? "Pagos del alumno" : nombreMes(mesVista)}</h1></div>
        {esActual && !soloAlumno && <form action={generarCuotas} className="flex flex-wrap items-center gap-2">
          <select name="periodo" defaultValue={mes} aria-label="Mes de las cuotas" className="campo w-auto py-2.5">
            <option value={mes}>{mes}</option>
            <option value={mesSiguiente}>{mesSiguiente}</option>
          </select>
          <button className="btn-primario">Generar cuotas</button>
        </form>}
        {!esActual && !soloAlumno && (
          <div className="flex flex-wrap gap-2">
            <a href={`/panel/pagos/informe?mes=${mesVista}`} download className="btn-secundario">Descargar Excel del mes</a>
            <a href="/panel/pagos" className="btn-primario">Volver al mes actual</a>
          </div>
        )}
      </header>
      <section className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-3">
        <div className="rounded-2xl bg-menta p-5"><p className="text-[13px]">{esActual ? "Cobrado este mes" : "Cobrado ese mes"}</p><p className="mt-1 text-xl font-bold whitespace-nowrap sm:text-3xl">{formatoPesos(cobrado)}</p></div>
        <div className="tarjeta p-5"><p className="text-[13px]">Por cobrar</p><p className="mt-1 text-xl font-bold whitespace-nowrap sm:text-3xl">{formatoPesos(porCobrar)}</p></div>
        <div className="tarjeta p-5"><p className="text-[13px]">Comprobantes a revisar</p><p className="mt-1 text-xl font-bold whitespace-nowrap sm:text-3xl">{aRevisar}</p></div>
      </section>
      <nav className="flex flex-wrap gap-2.5">
        {FILTROS.map(([k, t]) => (
          <a key={k} href={enlace({ f: k })} className={`rounded-full px-4 py-2.5 text-sm ${filtro === k ? "bg-ciruela text-crema" : "border-[1.5px] border-ciruela text-ciruela"}`}>{t}</a>
        ))}
      </nav>
      <div className="grid gap-6 lg:grid-cols-2">
        <details className="tarjeta" id="registrar">
          <summary className="cursor-pointer list-none font-bold text-petroleo [&::-webkit-details-marker]:hidden">＋ Registrar un pago o una deuda</summary>
          <FormAccion action={registrarPago} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="etiqueta sm:col-span-2">Alumno
              <select name="alumno" required defaultValue="" className="campo">
                <option value="" disabled>Elegí</option>
                {alumnos?.map((a) => <option key={a.id} value={a.id}>{a.full_name}{a.pagador ? ` (paga ${a.pagador})` : ""}</option>)}
              </select>
            </label>
            <label className="etiqueta">Tipo
              <select name="tipo" className="campo"><option value="mensual">Cuota mensual</option><option value="suelta">Clase suelta</option><option value="extra">Otro (entradas, piano…)</option></select>
            </label>
            <label className="etiqueta">Mes (si es cuota)<input type="month" name="periodo" defaultValue={mes} className="campo" /></label>
            <label className="etiqueta sm:col-span-2">Concepto<input name="concepto" placeholder="Ej. Cuota noviembre · 2 veces por semana" className="campo" /></label>
            <label className="etiqueta">Monto ($)<input name="monto" inputMode="numeric" required className="campo" /></label>
            <label className="etiqueta">Estado
              <select name="estado" className="campo"><option value="pagado">Ya lo pagó</option><option value="pendiente">Lo debe</option></select>
            </label>
            <label className="etiqueta sm:col-span-2">Cómo pagó
              <select name="metodo" defaultValue="" className="campo"><option value="">—</option><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="mercadopago">Mercado Pago</option></select>
            </label>
            <label className="etiqueta sm:col-span-2">Comprobante (opcional: foto, captura o PDF)
              <input type="file" name="archivo" accept="image/*,application/pdf" className="campo py-2" />
            </label>
            <button className="btn-primario sm:col-span-2">Guardar</button>
          </FormAccion>
        </details>
        <details className="tarjeta">
          <summary className="cursor-pointer list-none font-bold text-petroleo [&::-webkit-details-marker]:hidden">＋ Cargo extra para varias personas</summary>
          <FormAccion action={cargarExtra} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="etiqueta sm:col-span-2">Concepto<input name="concepto" required placeholder="Ej. Entrada muestra" className="campo" /></label>
            <label className="etiqueta">Monto por unidad ($)<input name="monto" inputMode="numeric" required className="campo" /></label>
            <label className="etiqueta">Estado
              <select name="estado" className="campo"><option value="pendiente">Lo deben</option><option value="pagado">Ya lo pagaron</option></select>
            </label>
            <fieldset className="flex max-h-64 flex-col gap-1.5 overflow-y-auto rounded-xl bg-crema p-3 sm:col-span-2">
              <legend className="sr-only">Personas</legend>
              {alumnos?.map((a) => (
                <div key={a.id} className="flex items-center gap-2">
                  <input type="checkbox" name="alumnos" value={a.id} id={`ex-${a.id}`} className="size-5 accent-petroleo" />
                  <label htmlFor={`ex-${a.id}`} className="flex-1 text-sm">{a.full_name}</label>
                  <input name={`cant-${a.id}`} type="number" min={1} defaultValue={1} aria-label={`Cantidad para ${a.full_name}`} className="campo w-16 px-2 py-1 text-sm" />
                </div>
              ))}
            </fieldset>
            <p className="text-xs sm:col-span-2">La cantidad multiplica el monto (ej. 3 entradas).</p>
            <button className="btn-primario sm:col-span-2">Cargar</button>
          </FormAccion>
        </details>
      </div>
      {soloAlumno && (
        <p className="flex flex-wrap items-center gap-3 rounded-xl bg-menta px-4 py-3 text-sm">
          Mostrando solo los pagos de <strong>{lista[0]?.profiles?.full_name ?? "este alumno"}</strong>.
          <a href="/panel/pagos" className="font-bold underline">Ver todos</a>
        </p>
      )}
      <section className="tarjeta flex flex-col p-2 sm:p-4">
        <div className="hidden grid-cols-[1.2fr_1.4fr_1fr_1fr_0.9fr_1.4fr] gap-3 px-3 pb-2 text-[13px] font-bold md:grid">
          <span>Alumno</span><span>Concepto</span><span>Monto</span><span>Estado</span><span>Método</span><span />
        </div>
        {lista.length === 0 && <p className="p-4 text-center">No hay pagos para mostrar. Generá las cuotas del mes con el botón de arriba.</p>}
        {lista.map((p) => (
          <div key={p.id} className="grid grid-cols-2 items-center gap-x-3 gap-y-1.5 border-t border-arena p-3 first:border-t-0 md:grid-cols-[1.2fr_1.4fr_1fr_1fr_0.9fr_1.4fr] md:first:border-t">
            <span className="font-bold md:order-1">{p.profiles?.full_name}</span>
            <span className="justify-self-end md:order-4 md:justify-self-auto"><Estado valor={p.status} /></span>
            <span className="text-sm md:order-2">{conceptoPago(p)}{esActual && !soloAlumno && p.mes < mes && <span className="ml-1.5 chip bg-[#FBE3C8]">deuda de {MESES[Number(p.mes.slice(5, 7)) - 1]}</span>}</span>
            <span className="justify-self-end whitespace-nowrap font-bold md:order-3 md:justify-self-auto md:font-normal">
              {formatoPesos(total(p))}{total(p) > p.amount && <span className="block text-xs font-normal">incluye recargo</span>}
            </span>
            <span className="text-sm text-ciruela/80 md:order-5">{p.method ? (METODO[p.method] ?? p.method) : "—"}</span>
            <div className="col-span-2 flex flex-wrap items-center gap-3 md:order-6 md:col-span-1 md:justify-end">
              {p.comprobante && <a href={p.comprobante} target="_blank" rel="noreferrer" className="text-sm font-bold">Ver comprobante</a>}
              <Modal titulo={p.comprobante ? "Cambiar comprobante" : "Adjuntar comprobante"} subtitulo={`${p.profiles?.full_name} · ${conceptoPago(p)}`}
                boton={p.comprobante ? "Cambiar comprobante" : "Adjuntar comprobante"} botonClassName="text-[13px] underline">
                <FormAccion action={adjuntarComprobante} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="etiqueta">Cómo pagó
                    <select name="metodo" defaultValue={p.method ?? "transferencia"} className="campo">
                      <option value="transferencia">Transferencia</option><option value="mercadopago">Mercado Pago</option><option value="efectivo">Efectivo</option>
                    </select>
                  </label>
                  <label className="etiqueta">Comprobante (foto, captura o PDF)<input type="file" name="archivo" accept="image/*,application/pdf" required className="campo py-2" /></label>
                  <button className="btn-primario">Guardar comprobante</button>
                </FormAccion>
              </Modal>
              <Modal titulo="Corregir pago" subtitulo={`${p.profiles?.full_name} · ${conceptoPago(p)}`} boton="Corregir"
                botonClassName="rounded-full border border-arena px-3 py-1.5 text-[13px] font-bold hover:bg-crema">
                <FormAccion action={corregirPago} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={p.id} />
                  <fieldset className="sm:col-span-2">
                    <legend className="mb-1.5 text-sm font-medium">Estado</legend>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      {[["pagado", "Pagado"], ["pendiente", "Lo debe"], ["anulado", "Borrar"]].map(([v, t]) => (
                        <label key={v} className="flex cursor-pointer items-center justify-center rounded-xl border-[1.5px] border-[#D9CCE4] px-2 py-2.5 text-center has-[:checked]:border-petroleo has-[:checked]:bg-menta has-[:checked]:font-bold">
                          <input type="radio" name="estado" value={v} defaultChecked={(p.status === "en_revision" ? "pendiente" : p.status) === v} className="sr-only" />{t}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="etiqueta">Monto ($)<input name="monto" inputMode="numeric" defaultValue={p.amount} required className="campo" /></label>
                  <label className="etiqueta">Recargo cobrado ($)<input name="recargo" inputMode="numeric" defaultValue={p.surcharge || ""} placeholder="0" className="campo" /></label>
                  <label className="etiqueta sm:col-span-2">Cómo pagó
                    <select name="metodo" defaultValue={p.method ?? ""} className="campo">
                      <option value="">—</option><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="mercadopago">Mercado Pago</option>
                    </select>
                  </label>
                  <label className="etiqueta sm:col-span-2">Concepto <span className="text-xs font-normal">(opcional)</span><input name="concepto" defaultValue={p.concepto ?? ""} className="campo" /></label>
                  {p.kind === "mensual" && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="sin_recargo" defaultChecked={p.aplica_recargo === false} className="size-5 accent-petroleo" /> No cobrarle recargo por pagar tarde</label>}
                  <p className="text-xs text-ciruela/70 sm:col-span-2">«Recargo cobrado» es lo que pagó de más (mora o Mercado Pago). Si lo debe, el recargo se calcula solo. «Borrar» lo saca de la lista y de los totales.</p>
                  <button className="btn-primario sm:col-span-2">Guardar corrección</button>
                </FormAccion>
              </Modal>
              {p.status === "en_revision" && (
                <>
                  <form action={confirmarPago}><input type="hidden" name="id" value={p.id} /><button className="btn-primario px-3 py-2 text-[13px]">Confirmar</button></form>
                  <form action={rechazarComprobante}><input type="hidden" name="id" value={p.id} /><button className="py-2 text-[13px] underline">Rechazar</button></form>
                </>
              )}
              {p.status === "pendiente" && p.profiles?.phone && (
                <BotonWhatsApp texto="" telefono={p.profiles.phone} nombre={p.profiles.full_name} acepta={p.profiles.acepta_whatsapp}
                  datos={{ ...datosPago({ amount: total(p), period: p.period }, cfg.diaVencimiento) }} mensajes={mensajesWpp}
                  preferido={p.kind === "mensual" && p.period === periodoActual() ? "Cuota del mes" : "Pago pendiente"}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white hover:bg-[#1ebe5b]" />
              )}
              {p.status === "pendiente" && (
                <form action={confirmarPago} className="flex flex-wrap gap-3">
                  <input type="hidden" name="id" value={p.id} />
                  <button name="metodo" value="efectivo" className="py-2 text-[13px] font-bold text-petroleo">Cobré efectivo</button>
                  <button name="metodo" value="transferencia" className="py-2 text-[13px] font-bold text-petroleo">Cobré transferencia</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </section>
      {!soloAlumno && carpetas.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-2xl">Meses anteriores</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3">
            {carpetas.map((c) => (
              <a key={c.mes} href={`?mes=${c.mes}`} className={`group flex flex-col gap-1 rounded-2xl border-[1.5px] p-4 transition-colors hover:border-petroleo hover:bg-white ${c.mes === mesVista ? "border-petroleo bg-white" : "border-arena bg-crema"}`}>
                <span className="flex items-center gap-2 font-bold first-letter:uppercase">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 text-lila-oscuro" fill="currentColor"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2h8.4A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /></svg>
                  {nombreMes(c.mes)}
                </span>
                <span className="text-sm">Cobrado {formatoPesos(c.cobrado)}</span>
                <span className="text-xs text-ciruela/70">{c.cantidad} {c.cantidad === 1 ? "movimiento" : "movimientos"}{c.pendientes ? ` · ${c.pendientes} sin pagar` : " · todo cobrado"}</span>
              </a>
            ))}
          </div>
        </section>
      )}
      <section className="flex flex-wrap gap-x-8 gap-y-2 rounded-2xl bg-lila-suave px-6 py-5 text-sm">
        <strong>Reglas automáticas:</strong>
        <span>Cuota mensual del 1 al {cfg.diaVencimiento}; después suma {cfg.recargoPct}%</span>
        <span>Clase suelta: al reservar o el mismo día</span>
        <span>Mercado Pago se acredita solo</span>
        <span>Transferencia: el alumno sube el comprobante y vos confirmás</span>
      </section>
    </>
  );
}
