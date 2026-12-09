import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { createAdminClient } from "@/lib/supabase/server";
import { entrarConAcceso } from "@/app/actions/acceso";
import { msAhora } from "@/lib/reglas";
import { BotonEnviar } from "@/components/BotonEnviar";
import { getPerfil } from "@/lib/auth";

async function Contenido({ params, searchParams }: PageProps<"/acceso/[token]">) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const valido = /^[0-9a-f-]{36}$/i.test(token);
  const { data: a } = valido
    ? await createAdminClient().from("profiles").select("full_name, acceso_vence").eq("acceso_token", token).maybeSingle()
    : { data: null };
  const vigente = !!a?.acceso_vence && Date.parse(a.acceso_vence) > msAhora();
  const nombre = a?.full_name?.split(" ")[0];
  return (
    <div className="tarjeta flex flex-col gap-4">
      {vigente && !sp.error ? (
        <>
          <h1 className="font-serif text-3xl font-normal leading-tight sm:text-4xl">¡Hola{nombre ? `, ${nombre}` : ""}!</h1>
          <p>Tocá el botón para entrar a la app de clases. Después vas a crear tu contraseña.</p>
          <form action={entrarConAcceso}>
            <input type="hidden" name="token" value={token} />
            <BotonEnviar className="btn-primario w-full sm:w-auto" cargando="Entrando…">Entrar a la app</BotonEnviar>
          </form>
        </>
      ) : sp.error === "fallo" ? (
        <>
          <h1 className="font-serif text-3xl font-normal leading-tight">Algo falló</h1>
          <p>No pudimos abrir tu cuenta. Probá de nuevo en un rato o avisale a Barbi.</p>
          {vigente && <form action={entrarConAcceso}><input type="hidden" name="token" value={token} /><BotonEnviar cargando="Entrando…">Probar de nuevo</BotonEnviar></form>}
        </>
      ) : (
        <>
          {(await getPerfil()) ? (
            <>
              <h1 className="font-serif text-3xl font-normal leading-tight">¡Ya entraste!</h1>
              <p>Este link ya se usó, pero tu sesión está abierta en este dispositivo.</p>
              <Link href="/app" className="btn-primario self-start">Ir a la app</Link>
            </>
          ) : (
            <>
              <h1 className="font-serif text-3xl font-normal leading-tight">Este link ya no sirve</h1>
              <p>Se venció o ya se usó. Si ya creaste tu contraseña, entrá directamente. Si no, pedile a Barbi que te mande uno nuevo.</p>
              <Link href="/ingresar" className="btn-primario self-start">Ingresar</Link>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function Acceso(props: PageProps<"/acceso/[token]">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-md flex-col gap-5">
        <Logo />
        <Suspense fallback={<div className="tarjeta h-40 animate-pulse" />}><Contenido {...props} /></Suspense>
      </div>
    </main>
  );
}
