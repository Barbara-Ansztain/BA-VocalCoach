import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { Logo } from "@/components/Logo";
import { requireAlumno } from "@/lib/auth";
import { salir } from "@/app/actions/auth";
import { TutorialAlumno } from "@/components/TutorialAlumno";
import { BotonTutorial } from "@/components/Tutorial";
import { Cargador } from "@/components/Cargador";
import { MenuDesplegable } from "@/components/MenuDesplegable";

const LINKS = [["/alumno", "Inicio"], ["/alumno/reservar", "Reservar"], ["/alumno/pagos", "Pagos"], ["/alumno/material", "Material"], ["/alumno/grabaciones", "Grabaciones"], ["/alumno/datos", "Mis datos"]];

export default function LayoutAlumno({ children }: LayoutProps<"/alumno">) {
  // Encabezado y menú al instante; solo el contenido espera los datos.
  const salirBoton = (
    <form action={salir}>
      <button className="flex size-10 items-center justify-center rounded-full bg-menta font-bold" aria-label="Salir" title="Salir">
        <Suspense fallback="·"><Inicial /></Suspense>
      </button>
    </form>
  );
  return (
    <div className="flex flex-1 flex-col">
      {/* Celular: barra de arriba con menú desplegable (abajo lo tapaba el cartel de Netlify y no entraban todas las secciones) */}
      <MenuDesplegable tourId="menu" className="sm:hidden" encabezado={<Logo chico />}>
        <nav className="grid grid-cols-2 gap-2">
          {LINKS.map(([h, t]) => <Link key={h} href={h} className="rounded-2xl bg-white px-4 py-3.5 font-medium shadow-sm hover:bg-menta">{t}</Link>)}
        </nav>
        <div className="mt-3 flex items-center justify-between border-t border-arena px-1 pt-3 text-sm">
          <BotonTutorial className="py-2 underline" />
          <form action={salir}><button className="py-2 underline">Salir</button></form>
        </div>
      </MenuDesplegable>
      {/* Compu y tablet: menú arriba en una línea */}
      <header className="mx-auto hidden w-full max-w-4xl items-center justify-between gap-4 px-5 py-5 sm:flex">
        <Link href="/alumno"><Logo chico /></Link>
        <nav data-tour="menu" className="flex flex-wrap gap-x-5 gap-y-1">{LINKS.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
        <BotonTutorial className="text-sm underline" />
        {salirBoton}
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-5 pt-5 pb-24 sm:pt-0 sm:pb-10">
        <Suspense fallback={<Cargador />}><SoloAlumno>{children}</SoloAlumno></Suspense>
      </main>
    </div>
  );
}

async function SoloAlumno({ children }: { children: ReactNode }) {
  await connection(); // la sesión se valida en cada pedido
  const alumno = await requireAlumno();
  return <>{children}<TutorialAlumno abierto={!alumno.tour_completed_at} /></>;
}

async function Inicial() {
  await connection();
  const alumno = await requireAlumno();
  return <>{alumno.full_name.charAt(0).toUpperCase() || "?"}</>;
}
