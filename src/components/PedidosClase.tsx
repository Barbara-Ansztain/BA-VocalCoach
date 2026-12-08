import { createClient } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/reglas";
import { FormAccion } from "@/components/FormAccion";
import { Modal } from "@/components/Modal";
import { aprobarPedido, rechazarPedido } from "@/app/actions/admin";

type Pedido = {
  id: string; starts_at: string; tipo: "reserva" | "reprogramacion"; created_at: string;
  profiles: { full_name: string; plan: string } | null; lessons: { starts_at: string } | null;
};

/** Pedidos de clase de los alumnos, agrupados por horario: la profe elige a quién le da cada uno. */
export async function PedidosClase() {
  const supabase = await createClient();
  const { data } = await supabase.from("solicitudes").select("id, starts_at, tipo, created_at, profiles(full_name, plan), lessons(starts_at)")
    .eq("estado", "pendiente").gte("starts_at", new Date().toISOString()).order("starts_at").order("created_at");
  const pedidos = (data ?? []) as unknown as Pedido[];
  if (!pedidos.length) return null;
  const porHorario = [...Map.groupBy(pedidos, (p) => p.starts_at)];
  return (
    <section id="pedidos" className="flex scroll-mt-20 flex-col gap-4 rounded-2xl border-2 border-petroleo bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-2xl leading-tight sm:text-[28px]">Pedidos de clase <span className="font-sans text-lg">· {pedidos.length}</span></h2>
        <p className="text-sm">No se agendan hasta que los confirmes.</p>
      </div>
      {porHorario.map(([inicio, lista]) => (
        <div key={inicio} className="flex flex-col gap-2 rounded-xl bg-crema p-3 sm:p-4">
          <p className="flex flex-wrap items-center gap-2 font-bold first-letter:uppercase">
            {fechaHora(inicio)}
            {lista.length > 1 && <span className="chip bg-[#FBE3C8]">{lista.length} lo piden · elegí a quién</span>}
          </p>
          {lista.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5">
              <span className="min-w-0 text-sm">
                <strong>{p.profiles?.full_name}</strong>
                <span className="block text-ciruela/70">{p.tipo === "reprogramacion" && p.lessons ? `Cambia su clase del ${fechaHora(p.lessons.starts_at)}` : "Clase nueva"}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <FormAccion action={aprobarPedido} className="flex flex-col items-end gap-1">
                  <input type="hidden" name="id" value={p.id} />
                  <button className="btn-primario px-4 py-2 text-sm">{lista.length > 1 ? "Dárselo" : "Confirmar"}</button>
                </FormAccion>
                <Modal titulo="No dar este horario" subtitulo={`${p.profiles?.full_name} · ${fechaHora(inicio)}`} boton="No"
                  botonClassName="rounded-full px-3 py-2 text-sm underline">
                  <FormAccion action={rechazarPedido} className="flex flex-col gap-3">
                    <input type="hidden" name="id" value={p.id} />
                    <label className="etiqueta">Motivo para el alumno <span className="text-xs font-normal">(opcional, le llega por mail)</span>
                      <input name="motivo" className="campo" placeholder="Ej. Ese día no puedo, probá el jueves" />
                    </label>
                    <button className="btn-secundario">Rechazar pedido</button>
                  </FormAccion>
                </Modal>
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
