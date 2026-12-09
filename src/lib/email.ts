import nodemailer from "nodemailer";
import { fechaHora } from "./reglas";
import { DOMINIO_USUARIOS } from "./usuario";

// Los mails salen por Gmail (o cualquier SMTP) con una "contraseña de aplicación".
// SMTP_USER = la cuenta (ej. bavocalcoach@gmail.com), SMTP_PASS = la contraseña de aplicación de 16 letras.
const usuario = process.env.SMTP_USER;
const transporte = usuario && process.env.SMTP_PASS
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user: usuario, pass: process.env.SMTP_PASS.replace(/\s/g, "") }, // Google la muestra con espacios
    })
  : null;
const FROM = `"BA - Vocal Coach" <${usuario}>`;

function plantilla(titulo: string, cuerpo: string) {
  return `<div style="font-family:Arial,sans-serif;background:#F5EFE6;padding:32px;color:#49304F">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px">
    <p style="margin:0 0 24px;font-family:Georgia,serif"><span style="font-size:28px;color:#9B7BB5">BA</span> <em style="font-size:18px">Vocal Coach</em></p>
    <h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0 0 16px">${titulo}</h1>
    ${cuerpo}
  </div></div>`;
}

/** Manda un mail. Devuelve true si salió. */
async function enviar(to: string | null | undefined, subject: string, html: string) {
  if (!to || to.endsWith("@" + DOMINIO_USUARIOS)) return false; // cuentas con usuario, sin mail real

  if (!transporte) {
    console.warn("[email] Falta SMTP_USER / SMTP_PASS; no se envió:", subject, "→", to);
    return false;
  }
  await transporte.sendMail({ from: FROM, to, subject, html, replyTo: process.env.ADMIN_EMAIL || undefined });
  return true;
}

/** Aviso de horario liberado (cuando se cancela una clase). */
export async function mailHorarioLiberado(p: { to: string; nombre: string; cuando: string; link: string }) {
  const nombre = p.nombre.split(" ")[0] || "";
  return enviar(p.to, "Se liberó un horario de clase", plantilla(`¡Hola${nombre ? `, ${nombre}` : ""}!`, `
    <p>Se liberó un horario: <strong>${p.cuando}</strong>.</p>
    <p>Si querés sumar una clase o recuperar una, reservalo desde la app antes de que lo tome otra persona:</p>
    <p style="margin:24px 0"><a href="${p.link}" style="background:#286B68;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;display:inline-block">Ver horario</a></p>`));
}

/** Link para entrar a la app y crear la contraseña. */
export async function mailAcceso(p: { to: string; nombre: string; link: string }) {
  const nombre = p.nombre.split(" ")[0] || "";
  return enviar(p.to, "Tu acceso a las clases de canto", plantilla(`¡Hola${nombre ? `, ${nombre}` : ""}!`, `
    <p>Ya tenés tu lugar en la app de clases: ahí ves tus clases, reservás, reprogramás y pagás.</p>
    <p>Tocá el botón para entrar y crear tu contraseña:</p>
    <p style="margin:24px 0"><a href="${p.link}" style="background:#286B68;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;display:inline-block">Entrar a la app</a></p>
    <p style="font-size:13px;color:#7A5A96">El link sirve durante 7 días, hasta que termines de crear tu cuenta. Si se vence, pedile uno nuevo a Barbi.</p>`));
}

/** Aviso de agenda al reservar o reprogramar. Si es online lleva el link de Zoom. */
export async function mailClaseAgendada(p: {
  to: string | null; nombre: string; inicio: string; modalidad: "presencial" | "online"; zoomUrl?: string | null; reprogramada?: boolean;
}) {
  const cuando = fechaHora(p.inicio);
  const donde = p.modalidad === "online"
    ? p.zoomUrl
      ? `<p>Es online. Entrá con este link:</p><p><a href="${p.zoomUrl}" style="background:#286B68;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;display:inline-block">Entrar a Zoom</a></p>`
      : `<p>Es online. Te mando el link de Zoom antes de la clase.</p>`
    : `<p>Es presencial, en Palermo.</p>`;
  await enviar(
    p.to,
    p.reprogramada ? `Clase reprogramada: ${cuando}` : `Clase agendada: ${cuando}`,
    plantilla(
      `¡Hola, ${p.nombre}!`,
      `<p>Tu clase quedó ${p.reprogramada ? "reprogramada" : "agendada"} para el <strong>${cuando}</strong>.</p>${donde}
       <p style="font-size:13px">Si no podés venir, avisá con al menos 24 h desde tu perfil para poder recuperarla.</p>`,
    ),
  );
}

export async function mailNuevaConsulta(c: { nombre: string; email: string; telefono?: string | null; mensaje?: string | null }) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) return;
  await enviar(to, `Nueva consulta de ${c.nombre}`, plantilla("Nueva consulta",
    `<p><strong>${c.nombre}</strong> · ${c.email}${c.telefono ? " · " + c.telefono : ""}</p><p>${c.mensaje ?? ""}</p>`));
}

/** A la profe: un alumno pidió una clase o reprogramar. `to` es el mail de la profe (o ADMIN_EMAIL para la principal). */
export async function mailPedidoNuevo(p: { to: string | null | undefined; alumno: string; inicio: string; reprogramacion: boolean; antes?: string | null; link: string }) {
  if (!p.to) return false;
  const que = p.reprogramacion ? "quiere reprogramar su clase" : "pidió una clase";
  return enviar(p.to, `${p.alumno} ${que}`, plantilla(p.reprogramacion ? "Pedido de reprogramación" : "Pedido de clase", `
    <p><strong>${p.alumno}</strong> ${que}${p.antes ? ` del <strong>${fechaHora(p.antes)}</strong>` : ""} para el <strong>${fechaHora(p.inicio)}</strong>.</p>
    <p>No se agenda hasta que vos lo confirmes. Si varios piden el mismo horario, elegís a quién se lo das.</p>
    <p style="margin:24px 0"><a href="${p.link}" style="background:#286B68;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;display:inline-block">Ver pedidos</a></p>`));
}

/** Al alumno: su pedido no se pudo dar (lo rechazó la profe o el horario se lo dio a otra persona). */
export async function mailPedidoRechazado(p: { to: string | null; nombre: string; inicio: string; motivo?: string | null; link: string }) {
  const nombre = p.nombre.split(" ")[0] || "";
  return enviar(p.to, "Sobre tu pedido de clase", plantilla(`Hola${nombre ? `, ${nombre}` : ""}`, `
    <p>Esta vez no se pudo confirmar tu pedido para el <strong>${fechaHora(p.inicio)}</strong>.${p.motivo ? ` ${p.motivo}` : ""}</p>
    <p>Podés elegir otro horario desde la app:</p>
    <p style="margin:24px 0"><a href="${p.link}" style="background:#286B68;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;display:inline-block">Ver horarios</a></p>`));
}

/** Manda un mail de prueba a ADMIN_EMAIL y devuelve el error real si falla (para Configuración). */
export async function probarMail(): Promise<{ ok?: string; error?: string }> {
  const to = process.env.ADMIN_EMAIL;
  if (!transporte) return { error: "Faltan SMTP_USER y SMTP_PASS en las variables de entorno." };
  if (!to) return { error: "Falta ADMIN_EMAIL en las variables de entorno." };
  try {
    await transporte.sendMail({ from: FROM, to, subject: "Prueba de BA - Vocal Coach", html: plantilla("¡Funciona!", "<p>Los mails de la app ya salen bien.</p>") });
    return { ok: `Listo: se mandó un mail de prueba a ${to}.` };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/535|Username and Password not accepted|BadCredentials/i.test(msg)) return { error: "Gmail rechazó el usuario o la contraseña de aplicación. Revisá SMTP_USER y SMTP_PASS." };
    return { error: `No se pudo mandar: ${msg}` };
  }
}
