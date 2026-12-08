import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { Logo } from "@/components/Logo";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { salir } from "@/app/actions/auth";
import { TutorialPanel } from "@/components/TutorialPanel";
import { BotonTutorial } from "@/components/Tutorial";
import { Cargador } from "@/components/Cargador";
import { MenuDesplegable } from "@/components/MenuDesplegable";

const LINKS = [
  ["/panel", "Hoy"], ["/panel/agenda", "Agenda"], ["/panel/alumnos", "Alumnos"], ["/panel/consultas", "Consultas"],
  ["/panel/pagos", "Pagos"], ["/panel/material", "Material"], ["/panel/configuracion", "Configuración"], ["/panel/ayuda", "Ayuda"],
];

export default function LayoutPanel({ children }: LayoutProps<"/panel">) {
  // El menú se dibuja al instante (es fijo); solo el contenido espera los datos.
  const enlaces = LINKS.map(([href, texto]) => (
    <Link key={href} href={href} className="flex items-center justify-between rounded-xl px-3 py-3 hover:bg-white/10">
      {texto}
      {texto === "Consultas" && <Suspense fallback={null}><ConsultasNuevas /></Suspense>}
      {texto === "Hoy" && <Suspense fallback={null}><PedidosNuevos /></Suspense>}
    </Link>
  ));
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Celular y tablet: barra arriba con menú desplegable */}
      <MenuDesplegable oscuro tourId="menu" className="lg:hidden" encabezado={<Logo claro chico />}>
        <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LINKS.map(([href, texto]) => (
            <Link key={href} href={href} className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 px-4 py-3.5 font-medium hover:bg-white/20">
              {texto}
              {texto === "Consultas" && <Suspense fallback={null}><ConsultasNuevas /></Suspense>}
              {texto === "Hoy" && <Suspense fallback={null}><PedidosNuevos /></Suspense>}
            </Link>
          ))}
        </nav>
        <div className="mt-3 flex items-center justify-between border-t border-white/15 px-1 pt-3 text-sm">
          <BotonTutorial className="py-2 opacity-85 hover:opacity-100" />
          <form action={salir}><button className="py-2 opacity-85 hover:opacity-100">Salir</button></form>
        </div>
      </MenuDesplegable>
      {/* Escritorio: menú lateral fijo */}
      <nav data-tour="menu" className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 bg-ciruela px-4 py-8 text-crema lg:flex">
        <div className="px-3 pb-7"><Logo claro /></div>
        {enlaces}
        <BotonTutorial className="mt-auto px-3 py-3 text-left text-sm opacity-80 hover:opacity-100" />
        <form action={salir}><button className="px-3 py-3 text-sm opacity-80 hover:opacity-100">Salir</button></form>
      </nav>
      <main className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-8 sm:py-10">
        <Suspense fallback={<Cargador />}><SoloAdmin>{children}</SoloAdmin></Suspense>
      </main>
    </div>
  );
}

async function SoloAdmin({ children }: { children: ReactNode }) {
  await connection(); // la sesión se valida en cada pedido
  const perfil = await requireAdmin();
  return <>{children}<TutorialPanel abierto={!perfil.tour_completed_at} /></>;
}

async function ConsultasNuevas() {
  await connection();
  await requireAdmin();
  const supabase = await createClient();
  const { count } = await supabase.from("consultations").select("id", { count: "exact", head: true }).eq("status", "nueva");
  return count ? <span className="rounded-full bg-lila px-2 text-sm text-white">{count}</span> : null;
}

/** Cantidad de pedidos de clase sin responder (al lado de «Hoy»). */
async function PedidosNuevos() {
  await connection();
  await requireAdmin();
  const supabase = await createClient();
  const { count } = await supabase.from("solicitudes").select("id", { count: "exact", head: true }).eq("estado", "pendiente").gte("starts_at", new Date().toISOString());
  return count ? <span className="rounded-full bg-petroleo px-2 text-sm text-white" title="Pedidos de clase para confirmar">{count}</span> : null;
}
