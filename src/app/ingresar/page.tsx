import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { FormIngresar } from "./FormIngresar";
import { BotonGoogle } from "@/components/BotonGoogle";

async function IngresarContenido({ searchParams }: Pick<PageProps<"/ingresar">, "searchParams">) {
  const sp = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link href="/"><Logo /></Link>
        <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">Ingresar</h1>
        {sp.creada && <p className="rounded-xl bg-menta p-3 text-sm">¡Cuenta creada! Ingresá con tu mail y contraseña.</p>}
        {sp.error === "link" && <p className="rounded-xl bg-lila-suave p-3 text-sm">El link venció o ya se usó. Pedí uno nuevo.</p>}
        {sp.error === "google" && <p className="rounded-xl bg-lila-suave p-3 text-sm">No se pudo entrar con Google. Probá de nuevo o entrá con tu mail.</p>}
        {sp.error === "sin-acceso" && (
          <p className="rounded-xl bg-lila-suave p-3 text-sm">
            {typeof sp.mail === "string" && sp.mail ? <>El mail <strong>{sp.mail}</strong> no está registrado.</> : "Ese mail no está registrado."} Entrá con la cuenta de Google del mail que le diste a Barbi, o pedile que te dé acceso con este.
          </p>
        )}
        <div className="tarjeta flex flex-col gap-3">
          <BotonGoogle next={typeof sp.next === "string" ? sp.next : ""} />
          <p className="text-center text-xs text-ciruela/70">Usá la cuenta de Google del mail con el que Barbi te registró. Quedás conectada/o en este dispositivo.</p>
        </div>
        <p className="flex items-center gap-3 text-xs uppercase tracking-wide text-ciruela/60"><span className="h-px flex-1 bg-arena" />o con tu mail<span className="h-px flex-1 bg-arena" /></p>
        <FormIngresar next={typeof sp.next === "string" ? sp.next : ""} />
        <p className="text-sm">¿Todavía no tenés cuenta? <Link href="/#consulta" className="font-bold">Escribime</Link> y te doy acceso.</p>
      </div>
    </main>
  );
}

export default function Ingresar({ searchParams }: PageProps<"/ingresar">) {
  return <Suspense fallback={null}><IngresarContenido searchParams={searchParams} /></Suspense>;
}
