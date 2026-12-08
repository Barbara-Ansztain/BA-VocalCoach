import { connection } from "next/server";
import { requireAlumno } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { conceptoPago, fechaHora, formatoPesos, recargoCuota, estadoCuota, recargoMp } from "@/lib/reglas";
import { FormAccion } from "@/components/FormAccion";
import { pagarConMercadoPago, subirComprobante } from "@/app/actions/alumno";
import { getConfig } from "@/lib/config";
import { mercadoPagoActivo } from "@/lib/mercadopago";

const ESTADO: Record<string, [string, string]> = {
  pendiente: ["Pendiente", "bg-lila-suave"], en_revision: ["En revisión", "bg-arena"], pagado: ["Pagado", "bg-menta"], anulado: ["Anulado", "bg-arena"],
};

const METODO: Record<string, string> = { mercadopago: "Mercado Pago", transferencia: "Transferencia", efectivo: "Efectivo" };

export default async function PagosAlumno({ searchParams }: PageProps<"/alumno/pagos">) {
  await connection(); // la hora actual se calcula en cada visita
  await requireAlumno();
  const sp = await searchParams;
  const supabase = await createClient();
  const cfg = await getConfig();
  const { data: pagos } = await supabase.from("payments").select("*, lessons(starts_at)").neq("status", "anulado").order("created_at", { ascending: false });
  const pendientes = (pagos ?? []).filter((p) => p.status === "pendiente");
  const resto = (pagos ?? []).filter((p) => p.status !== "pendiente");

  return (
    <>
      <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">Pagos</h1>
      {sp.mp === "ok" && <p className="rounded-xl bg-menta p-3 text-sm">¡Gracias! Mercado Pago confirmó tu pago. Puede tardar unos minutos en aparecer.</p>}
      {sp.mp === "pendiente" && <p className="rounded-xl bg-arena p-3 text-sm">Tu pago quedó pendiente (por ejemplo, si elegiste pagar en efectivo en un Rapipago o Pago Fácil). Se marca solo cuando Mercado Pago lo acredite.</p>}
      {sp.mp === "error" && <p className="rounded-xl bg-lila-suave p-3 text-sm">El pago no se completó. Podés intentar de nuevo.</p>}
      <p className="text-sm">Clase suelta: al reservar o el mismo día. Cuota mensual: del 1 al {cfg.diaVencimiento}; después, {cfg.recargoPct}% de recargo.</p>

      {pendientes.length === 0 && <p className="tarjeta">No tenés pagos pendientes.</p>}
      {pendientes.map((p) => {
        const recargo = p.kind === "mensual" && p.period && p.aplica_recargo !== false ? recargoCuota(p.amount, p.period, cfg) : 0;
        return (
          <section key={p.id} className="tarjeta flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">
                {p.kind === "suelta" && p.lessons?.starts_at ? <span className="first-letter:uppercase">Clase del {fechaHora(p.lessons.starts_at)}</span> : conceptoPago(p)}
              </h2>
              <p className="text-2xl font-bold">{formatoPesos(p.amount + recargo)}</p>
            </div>
            {p.kind === "mensual" && estadoCuota(p.period, cfg) === "aviso" && <p className="rounded-xl bg-menta p-3 text-sm font-bold">Vence el día {cfg.diaVencimiento}: pagala antes y evitás el {cfg.recargoPct}% de recargo.</p>}
            {recargo > 0 && <p className="rounded-xl bg-[#FBE3C8] p-3 text-sm">Vencida: incluye {formatoPesos(recargo)} de recargo por pagar después del día {cfg.diaVencimiento}.</p>}
            {mercadoPagoActivo() && (
              <form action={pagarConMercadoPago}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn-primario w-full">Pagar con Mercado Pago{cfg.recargoMpPct > 0 ? ` · ${formatoPesos(p.amount + recargo + recargoMp(p.amount + recargo, cfg.recargoMpPct))}` : ""}</button>
                {cfg.recargoMpPct > 0 && <p className="mt-1.5 text-xs">Con Mercado Pago se suma un {cfg.recargoMpPct}% por los costos e impuestos de la plataforma. Por transferencia o en efectivo pagás {formatoPesos(p.amount + recargo)}.</p>}
              </form>
            )}
            <FormAccion action={subirComprobante} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={p.id} />
              <p className="basis-full text-sm font-bold">¿Ya pagaste por transferencia o Mercado Pago? Subí el comprobante</p>
              <label className="etiqueta">Cómo pagaste
                <select name="metodo" className="campo"><option value="transferencia">Transferencia</option><option value="mercadopago">Mercado Pago (alias o link)</option></select>
              </label>
              <label className="etiqueta flex-1">Comprobante (foto, captura o PDF)
                <input type="file" name="archivo" accept="image/*,application/pdf" required className="campo py-2" />
              </label>
              <button className="btn-secundario">Subir</button>
            </FormAccion>
            <p className="text-xs">Si pagás en efectivo, Barbi lo marca como pagado en la clase.</p>
          </section>
        );
      })}

      {resto.length > 0 && (
        <section className="tarjeta flex flex-col">
          <h2 className="mb-2 text-lg font-bold">Historial</h2>
          {resto.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-arena py-3 text-sm">
              <span>{conceptoPago(p)}{p.method ? ` · ${METODO[p.method] ?? p.method}` : ""}</span>
              <span className="font-bold">{formatoPesos(p.amount + p.surcharge)}</span>
              <span className={`chip ${ESTADO[p.status][1]}`}>{ESTADO[p.status][0]}</span>
              {p.status !== "anulado" && (
                <details className="basis-full">
                  <summary className="cursor-pointer text-[13px] underline">{p.receipt_path ? "Comprobante subido · cambiarlo" : "Subir comprobante"}</summary>
                  <FormAccion action={subirComprobante} className="mt-2 flex flex-wrap items-end gap-2 rounded-xl bg-crema p-3">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="file" name="archivo" accept="image/*,application/pdf" required aria-label="Comprobante" className="campo flex-1 py-2" />
                    <button className="btn-secundario px-3 py-2 text-[13px]">Subir</button>
                  </FormAccion>
                </details>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
