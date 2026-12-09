// Guía de ayuda del panel: preguntas frecuentes en lenguaje simple.
// "palabras" son otras formas en que alguien puede preguntar lo mismo (sin tildes ni mayúsculas).

export type Ayuda = {
  id: string;
  tema: string;
  pregunta: string;
  palabras: string;
  pasos: string[];
  ir?: { href: string; texto: string };
};

export const TEMAS = ["Clases y agenda", "Alumnos", "Cobros", "Consultas", "Material y grabaciones", "Configuración", "General"] as const;

export const AYUDA: Ayuda[] = [
  // ───────── Clases y agenda
  {
    id: "nueva-clase", tema: "Clases y agenda", pregunta: "¿Cómo agendo una clase?",
    palabras: "agendar sacar reservar crear poner anotar nueva clase turno dar una clase agregar clase",
    pasos: [
      "Tocá «+ Nueva clase» (está en Hoy y en Agenda).",
      "Elegí el alumno, la fecha y la hora. Si dura más de una hora, elegí también el «Hasta».",
      "Tocá «Crear clase». Si es online, se crea sola la reunión de Zoom.",
    ],
    ir: { href: "/panel/agenda#nueva", texto: "Ir a Nueva clase" },
  },
  {
    id: "clase-alumno-nuevo", tema: "Clases y agenda", pregunta: "¿Cómo agendo una clase a alguien que no está cargado (por ejemplo, alguien que no va a usar la app)?",
    palabras: "alumno nuevo persona nueva no esta cargado abuela abuelita no usa la app sin celular primera vez clase de prueba",
    pasos: [
      "Tocá «+ Nueva clase».",
      "En «Alumno», elegí «＋ Alumno nuevo…».",
      "Escribí su nombre (el WhatsApp y el mail son opcionales), el plan y si es presencial u online.",
      "Elegí fecha y hora y tocá «Crear clase». Queda cargado en Alumnos con un puntito naranja: lo manejás vos.",
    ],
    ir: { href: "/panel/agenda#nueva", texto: "Ir a Nueva clase" },
  },
  {
    id: "mover-clase", tema: "Clases y agenda", pregunta: "¿Cómo cambio una clase de día u hora?",
    palabras: "mover cambiar reprogramar pasar otro dia otra hora cambiar horario correr la clase postergar adelantar",
    pasos: [
      "Tocá la clase en Hoy o en la Agenda: se abre su página.",
      "En «Cambiar día, hora o duración» elegí el nuevo día y hora.",
      "Si querés, escribí el motivo y tocá «Mover clase». Queda marcada como reprogramada.",
    ],
    ir: { href: "/panel/agenda", texto: "Ir a la Agenda" },
  },
  {
    id: "cancelar-clase", tema: "Clases y agenda", pregunta: "¿Cómo cancelo una clase?",
    palabras: "cancelar suspender borrar eliminar sacar anular no hay clase no voy a dar la clase me enferme falto el alumno",
    pasos: [
      "Tocá la clase en Hoy o en la Agenda.",
      "En «Cancelar clase» elegí el motivo (feriado, me enfermé, el alumno avisó con tiempo, viaje u otro).",
      "Elegí si se cancela (se puede recuperar) o si la clase se pierde, y confirmá.",
      "Si te equivocaste, en esa misma página tocá «Volver a activarla».",
    ],
    ir: { href: "/panel/agenda", texto: "Ir a la Agenda" },
  },
  {
    id: "asistio", tema: "Clases y agenda", pregunta: "¿Cómo marco que un alumno vino o faltó?",
    palabras: "asistio vino falto presente ausente asistencia marcar vino a clase no vino",
    pasos: [
      "Tocá la clase en Hoy o en la Agenda.",
      "En «Más opciones» tocá «Asistió».",
      "Si no vino sin avisar, usá «Cancelar clase» y elegí que la clase se pierde.",
    ],
    ir: { href: "/panel", texto: "Ir a Hoy" },
  },
  {
    id: "virtual-presencial", tema: "Clases y agenda", pregunta: "¿Cómo paso una clase a virtual (Zoom) o a presencial?",
    palabras: "virtual online zoom presencial cambiar modalidad por zoom a distancia videollamada link",
    pasos: [
      "Tocá la clase.",
      "En «Más opciones» elegí virtual o presencial.",
      "Si pasa a virtual, se crea el link de Zoom solo y al alumno le aparece en su app.",
      "Los alumnos también pueden pasarla a virtual ellos mismos desde su app con «¿Te vas de vacaciones? Tomarla virtual».",
    ],
  },
  {
    id: "zoom", tema: "Clases y agenda", pregunta: "¿Cómo se crean los links de Zoom de las clases online?",
    palabras: "zoom link reunion crear link videollamada online virtual no tiene link entrar a zoom",
    pasos: [
      "Solos: todos los días a la mañana la app revisa las clases online de las próximas 4 semanas y les crea la reunión de Zoom a las que no la tengan.",
      "Si movés una clase, se mueve la misma reunión: el link no cambia.",
      "Si cancelás una clase o la pasás a presencial, la reunión se borra sola.",
      "Para entrar, tocá «Zoom» al lado de la clase en Hoy, o «Abrir Zoom» en la página de la clase. El alumno lo ve en su app.",
    ],
    ir: { href: "/panel", texto: "Ir a Hoy" },
  },
  {
    id: "etiqueta", tema: "Clases y agenda", pregunta: "¿Cómo le pongo un cartelito a una clase (por ejemplo «A reprogramar»)?",
    palabras: "etiqueta cartel cartelito nota marcar a reprogramar tentativa clase de prueba aviso",
    pasos: [
      "Tocá la clase y abrí «Más opciones».",
      "Elegí una etiqueta (A reprogramar, Tentativa, Clase de prueba, Virtual, Recupera feriado) o «Otra…» y escribila.",
      "Tocá «Guardar etiqueta». En la agenda se ve con otro color.",
    ],
  },
  {
    id: "vistas-agenda", tema: "Clases y agenda", pregunta: "¿Cómo veo la agenda por día, semana o mes?",
    palabras: "ver agenda calendario semana mes dia lista vista como google calendar",
    pasos: [
      "Entrá a «Agenda».",
      "Arriba a la derecha elegí «Día», «Semana», «Mes» o «Lista».",
      "Con las flechitas ‹ › pasás de semana o de mes, y «Hoy» te vuelve al día de hoy.",
      "Los huecos libres se pueden tocar para agendar una clase ahí.",
    ],
    ir: { href: "/panel/agenda", texto: "Ir a la Agenda" },
  },
  {
    id: "colores", tema: "Clases y agenda", pregunta: "¿Qué significan los colores de la agenda?",
    palabras: "colores significado verde violeta naranja lila color agenda",
    pasos: [
      "Verde agua: clase de alumno con plan mensual.",
      "Lila clarito: clase suelta.",
      "Violeta: clase reprogramada.",
      "Naranja: clase con cartel «A reprogramar» o «Tentativa».",
    ],
  },
  {
    id: "generar-clases", tema: "Clases y agenda", pregunta: "¿Cómo hago para que aparezcan las clases fijas de los próximos días?",
    palabras: "generar clases fijas horario fijo no aparecen las clases semana que viene proximo mes crear todas",
    pasos: [
      "Entrá a «Agenda» y tocá «Generar clases».",
      "Se crean las clases de los horarios fijos de cada alumno, salteando feriados, tus vacaciones y los alumnos en descanso.",
      "Podés tocarlo las veces que quieras: no duplica clases.",
    ],
    ir: { href: "/panel/agenda", texto: "Ir a la Agenda" },
  },
  {
    id: "pedidos", tema: "Clases y agenda", pregunta: "¿Cómo confirmo las clases que piden los alumnos?",
    palabras: "pedido pedidos confirmar aprobar aceptar rechazar solicitud reservar reprogramar alumno pidio espera esperando elegir quien horario",
    pasos: [
      "Los alumnos no reservan ni reprograman directo: mandan un pedido y les queda «Esperando confirmación». A vos te llega un mail.",
      "En «Hoy», arriba de todo, aparece «Pedidos de clase» (y un número al lado de «Hoy» en el menú).",
      "Tocá «Confirmar» y la clase se agenda (o se mueve, si era un cambio). Al alumno le llega el mail con los detalles y el Zoom si es online.",
      "Si varios piden el mismo horario, aparecen juntos: tocá «Dárselo» en el que elijas. A los demás les llega un aviso de que ese horario ya se dio.",
      "Para no darlo, tocá «No» y, si querés, escribí un motivo: le llega por mail.",
    ],
    ir: { href: "/panel#pedidos", texto: "Ir a Hoy" },
  },
  {
    id: "bloquear", tema: "Clases y agenda", pregunta: "¿Cómo bloqueo un horario o un día para que nadie reserve?",
    palabras: "bloquear cerrar ocupar no disponible no quiero que reserven tapar horario dia libre turno medico",
    pasos: [
      "En «Agenda», abrí «Bloquear horarios».",
      "Elegí desde qué día (y hasta qué día, si son varios). Podés bloquear todo el día o elegir desde y hasta qué hora.",
      "Tocá «Bloquear». Para desbloquear, tocá «Quitar» en la lista de abajo.",
    ],
    ir: { href: "/panel/agenda", texto: "Ir a la Agenda" },
  },
  {
    id: "duracion", tema: "Clases y agenda", pregunta: "¿Cómo hago una clase de una hora y media (u otra duración)?",
    palabras: "duracion hora y media 90 minutos mas larga media hora desde hasta dura",
    pasos: [
      "Al crear o mover una clase, elegí el «Desde» y el «Hasta» (por ejemplo, 16:30 a 18:00).",
      "Si siempre dura eso, cargalo en el horario fijo del alumno (en su ficha, «Horarios fijos»): así todas sus clases salen con esa duración.",
    ],
  },

  // ───────── Alumnos
  {
    id: "agregar-alumno", tema: "Alumnos", pregunta: "¿Cómo cargo un alumno nuevo?",
    palabras: "agregar alumno cargar alumno nuevo alumna inscribir anotar sumar persona nueva",
    pasos: [
      "Entrá a «Alumnos» y tocá «＋ Agregar alumno».",
      "Escribí nombre, WhatsApp y mail (opcionales), el plan, y si tiene día fijo, el día y la hora.",
      "Tocá «Agregar».",
    ],
    ir: { href: "/panel/alumnos", texto: "Ir a Alumnos" },
  },
  {
    id: "invitar", tema: "Alumnos", pregunta: "¿Cómo le doy acceso a la app a un alumno?",
    palabras: "acceso invitar cuenta usuario que entre a la app mandar invitacion contraseña registrarse login link vencido vencio reenviar olvido",
    pasos: [
      "Entrá a «Alumnos» y tocá al alumno para abrir su ficha.",
      "En el recuadro «Cuenta» tocá «Dar acceso a la app», revisá su mail y tocá «Mandar acceso». Le llega un mail con un botón para entrar y crear su contraseña.",
      "Además te aparece «Mandar por WhatsApp» para mandarle el mismo link por chat (por si el mail no le llega).",
      "El link sirve 7 días, todas las veces que lo abra, hasta que termine de crear su cuenta. Si se le venció, tocá «Volver a mandarle el acceso». Si se olvidó la contraseña, «Mandarle un link para cambiar la contraseña».",
      "Al cargar un alumno nuevo también podés marcar «Darle acceso a la app ahora». Y si vino por el formulario de la página, tocá «Dar acceso» en «Consultas».",
    ],
    ir: { href: "/panel/alumnos", texto: "Ir a Alumnos" },
  },
  {
    id: "puntitos", tema: "Alumnos", pregunta: "¿Qué significan los puntitos de colores al lado de cada alumno?",
    palabras: "puntito punto verde naranja gris color estado alumno significado",
    pasos: [
      "Verde: está activo y usa la app.",
      "Naranja: está activo pero lo manejás vos (no usa la app).",
      "Gris: está inactivo (dejó o está en descanso).",
    ],
  },
  {
    id: "horario-fijo", tema: "Alumnos", pregunta: "¿Cómo le cargo o cambio el horario fijo a un alumno?",
    palabras: "horario fijo dia fijo cambiar horario todas las semanas cada 15 dias quincenal dos veces por semana",
    pasos: [
      "Abrí la ficha del alumno (en «Alumnos», tocalo).",
      "En «Horarios fijos» tocá «＋ Agregar horario»: elegí día, hora y hasta qué hora.",
      "Si viene cada 15 días, tildá esa opción e indicá desde qué fecha.",
      "Puede tener varios horarios (por ejemplo, lunes y viernes). Para sacar uno, tocá «Quitar».",
    ],
    ir: { href: "/panel/alumnos", texto: "Ir a Alumnos" },
  },
  {
    id: "descanso", tema: "Alumnos", pregunta: "¿Cómo marco que un alumno no viene por un tiempo (vacaciones, descanso)?",
    palabras: "inactivo descanso vacaciones pausa no viene este mes dejo de venir se fue volver reactivar baja",
    pasos: [
      "Abrí la ficha del alumno.",
      "En «Inactividad» elegí el motivo (Descanso, Vacaciones, No viene este mes u Otro) y desde cuándo.",
      "Si sabés hasta cuándo, ponelo; si no, dejalo vacío.",
      "Tocá «Marcar inactivo». Mientras tanto no se le generan clases ni cuotas. Para que vuelva, tocá «Reactivar».",
    ],
    ir: { href: "/panel/alumnos", texto: "Ir a Alumnos" },
  },
  {
    id: "datos-alumnos", tema: "Alumnos", pregunta: "¿Dónde veo los datos de mis alumnos (emergencia, cumpleaños, cuándo pueden recuperar)?",
    palabras: "datos alumnos planilla excel contacto de emergencia cumpleaños recuperar disponibilidad fotos redes factura mis datos ficha completa",
    pasos: [
      "Cada alumno los completa en «Mis datos», en su app. Es privado: solo lo ven él y vos.",
      "Para verlos todos juntos, entrá a «Alumnos» → «Planilla de datos». Ahí también podés tocar «Descargar Excel».",
      "Los de un alumno solo están en su ficha, en «Datos del alumno».",
      "Si no usa la app, completalos vos desde su ficha con «Completar o corregir sus datos».",
    ],
    ir: { href: "/panel/alumnos/planilla", texto: "Ir a la planilla" },
  },
  {
    id: "quien-paga", tema: "Alumnos", pregunta: "¿Cómo anoto que las clases las paga otra persona (por ejemplo, la mamá)?",
    palabras: "quien paga paga otra persona mama papa hermana nena chico menor pagador",
    pasos: [
      "Abrí la ficha del alumno y tocá «Editar ficha».",
      "En «Quién paga (si no es el alumno)» escribí el nombre (por ejemplo, «Su mamá Laura»).",
      "Tocá «Guardar».",
    ],
  },
  {
    id: "notas", tema: "Alumnos", pregunta: "¿Cómo anoto cosas de cada clase de un alumno?",
    palabras: "nota anotar apunte comentario observacion que trabajamos seguimiento",
    pasos: [
      "Abrí la ficha del alumno.",
      "En «Notas de clase» escribí lo que quieras y tocá «Guardar nota». Solo lo ves vos.",
    ],
  },

  {
    id: "whatsapp", tema: "Alumnos", pregunta: "¿Cómo le mando un WhatsApp con un mensaje ya escrito (recordatorio, cuota)?",
    palabras: "whatsapp wpp wsp mensaje recordatorio avisar escribir mandar mensaje recordar clase cuota",
    pasos: [
      "Tocá el botón verde de WhatsApp: está en la ficha del alumno, al lado de cada clase en Hoy, en la página de la clase y en los pagos pendientes.",
      "Elegí el mensaje (recordatorio de clase, cuota del mes, pago pendiente…). Se completa solo con su nombre, el día, la hora o el monto.",
      "Si querés, cambiá lo que quieras del texto y tocá «Abrir chat de WhatsApp»: se abre su chat con el mensaje pegado. Solo apretás enviar.",
      "En Hoy, la tarjeta «Recordatorios para mañana» te muestra a quién recordarle la clase del día siguiente.",
    ],
    ir: { href: "/panel", texto: "Ir a Hoy" },
  },
  {
    id: "whatsapp-mensajes", tema: "Configuración", pregunta: "¿Cómo agrego o cambio los mensajes de WhatsApp ya escritos?",
    palabras: "mensajes whatsapp plantillas agregar mensaje cambiar texto editar mensaje nuevo mensaje",
    pasos: [
      "Entrá a «Configuración» → «Mensajes de WhatsApp».",
      "Tocá un mensaje para cambiarle el nombre o el texto, y «Guardar». También lo podés borrar.",
      "Para uno nuevo, tocá «＋ Agregar un mensaje».",
      "Las palabras entre llaves se completan solas: {nombre}, {dia}, {hora}, {zoom}, {mes}, {monto}, {deuda} y {vencimiento}.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "whatsapp-permiso", tema: "Alumnos", pregunta: "¿Cómo anoto que un alumno no quiere recibir recordatorios por WhatsApp?",
    palabras: "no quiere whatsapp recordatorios baja permiso acepta mensajes no molestar",
    pasos: [
      "Abrí la ficha del alumno y, en «Editar ficha», destildá «Acepta recordatorios por WhatsApp». Tocá «Guardar».",
      "Ya no aparece en «Recordatorios para mañana», y si le querés escribir igual, la app te avisa que pidió no recibirlos.",
    ],
  },

  // ───────── Cobros
  {
    id: "cuotas", tema: "Cobros", pregunta: "¿Cómo genero las cuotas del mes?",
    palabras: "generar cuotas mes cobrar mensual cuota del mes crear deudas facturar",
    pasos: [
      "Entrá a «Pagos».",
      "Arriba elegí el mes y tocá «Generar cuotas».",
      "Se crea la cuota de cada alumno mensual activo (no a los que están en descanso todo el mes). Si ya existía, no la duplica.",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "registrar-pago", tema: "Cobros", pregunta: "¿Cómo anoto que alguien me pagó (efectivo o transferencia)?",
    palabras: "pago cobre me pagaron efectivo transferencia anotar pago registrar plata cobrado marcar pagado",
    pasos: [
      "Entrá a «Pagos» y buscá el pago pendiente.",
      "Tocá «Cobré efectivo» o «Cobré transferencia».",
      "Si el pago no estaba cargado, usá «＋ Registrar un pago o una deuda» y elegí «Ya lo pagó».",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "comprobante", tema: "Cobros", pregunta: "¿Cómo reviso un comprobante de transferencia que subió un alumno?",
    palabras: "comprobante revisar transferencia confirmar rechazar foto captura subio",
    pasos: [
      "En «Pagos» (o en Hoy, en «Pagos por cobrar») vas a ver los comprobantes a revisar.",
      "Tocá «Ver comprobante» para abrirlo.",
      "Tocá «Confirmar» si está bien, o «Rechazar» si no corresponde.",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "adjuntar-comprobante", tema: "Cobros", pregunta: "¿Cómo guardo un comprobante que me mandaron por WhatsApp?",
    palabras: "adjuntar subir guardar comprobante archivo foto captura whatsapp transferencia mercado pago pdf",
    pasos: [
      "Guardá la foto o el PDF en el celu o la compu.",
      "En «Pagos», en el renglón de ese pago, tocá «Adjuntar comprobante», elegí cómo pagó y el archivo, y tocá «Guardar».",
      "Si estás cargando un pago nuevo con «Registrar un pago o una deuda», ahí mismo hay un lugar para el comprobante.",
      "Los alumnos también pueden subirlo desde su app, eligiendo si pagaron por transferencia o por Mercado Pago. Fotos, capturas o PDF de hasta 5 MB.",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "recargos", tema: "Cobros", pregunta: "¿Cómo funcionan el vencimiento, el recargo y el aviso de la cuota?",
    palabras: "vencimiento vence recargo 10 por ciento mora alerta aviso importante dia cuota tarde atrasada cambiar dias",
    pasos: [
      "En «Configuración» → «Reglas y precios base» elegís: con cuánta anticipación aparece la alerta (por ejemplo, una semana antes del vencimiento), hasta qué día se paga sin recargo y el porcentaje de recargo.",
      "Desde ese aviso hasta el vencimiento, el alumno ve «Tu cuota vence el día…» y en Hoy te aparece «vence el…». Si el aviso arranca antes del 1, generá las cuotas del mes siguiente en «Pagos» (elegís el mes al lado de «Generar cuotas»).",
      "Desde el día siguiente al vencimiento se marca «vencida» y se suma el recargo. El botón de Mercado Pago ya cobra con recargo, y los links que se habían generado antes dejan de servir.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "recargo-mp", tema: "Cobros", pregunta: "¿Por qué se cobra más cuando pagan con Mercado Pago?",
    palabras: "mercado pago 15 por ciento recargo impuesto comision costo mas caro transferencia efectivo",
    pasos: [
      "Tus precios son para transferencia o efectivo. Con el botón de Mercado Pago se suma un porcentaje (15% al principio) por lo que te cobra la plataforma.",
      "El alumno lo ve antes de pagar, en el botón, y también está en los términos y en la página pública.",
      "Lo cambiás en «Configuración» → «Recargo por pagar con Mercado Pago (%)». Si ponés 0, no se suma nada.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "corregir-pago", tema: "Cobros", pregunta: "Me equivoqué al marcar un pago, ¿cómo lo corrijo?",
    palabras: "corregir error equivoque marque pagado sin pagar debe deuda desmarcar deshacer cambiar monto borrar eliminar pago cuota clase",
    pasos: [
      "Entrá a «Pagos» (o desde la ficha del alumno, en su recuadro «Pagos», tocá «Ver y corregir»).",
      "En el renglón del pago tocá «Corregir».",
      "Cambiá lo que haga falta: el estado («Pagado», «Lo debe» o «Borrar» si no corresponde), el monto, el recargo, cómo pagó o el concepto.",
      "Tocá «Guardar corrección». Los totales del mes y lo que ve el alumno se actualizan solos.",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "meses-anteriores", tema: "Cobros", pregunta: "¿Dónde veo los pagos de meses anteriores?",
    palabras: "meses anteriores viejos pasados historial archivo carpeta informe excel descargar noviembre octubre resumen mes",
    pasos: [
      "En «Pagos» se ve solo el mes actual (y arriba de todo, las deudas que quedaron sin pagar de otros meses).",
      "Abajo, en «Meses anteriores», hay una carpeta por mes con lo que se cobró y lo que quedó pendiente.",
      "Tocá una carpeta para ver ese mes. Ahí podés corregir pagos y tocar «Descargar Excel del mes» para guardar el informe.",
      "Con «Volver al mes actual» regresás.",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "feriados-auto", tema: "Configuración", pregunta: "¿Los feriados se cargan solos?",
    palabras: "feriados automaticos argentina google cargan solos puente turistico trabajo feriado quitar volver aparecer actualizar",
    pasos: [
      "Sí: los feriados de Argentina (incluidos los puentes turísticos) se cargan solos desde Google hasta fin del año que viene, y se actualizan todos los días.",
      "En «Configuración» → «Feriados» aparecen con la etiqueta «automático».",
      "Si un feriado trabajás, tocá «Quitar»: no vuelve a aparecer.",
      "Si el Gobierno mueve un feriado, la app lo cambia sola. Para traerlos al instante, tocá «Actualizar feriados ahora».",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "horario-liberado", tema: "Agenda", pregunta: "¿Cómo aviso que se liberó un horario porque se canceló una clase?",
    palabras: "liberado libre cancelaron cancelacion avisar difundir horario disponible grupo whatsapp mail alumnos recuperar ocupar",
    pasos: [
      "Cuando se cancela una clase y el horario queda libre, a los alumnos que usan la app les aparece solo un aviso en su inicio: «¡Se liberó un horario!», con un botón para pedirlo. En «Reservar» también figura como «liberado». Los pedidos te llegan a vos para que elijas a quién se lo das.",
      "Si querés difundirlo más: entrá a esa clase cancelada (desde la Agenda). Abajo aparece «Difundir el horario liberado».",
      "Tocá «Avisar por mail a los alumnos» (les llega a todos los que usan la app, menos a quien canceló) o «Mandar al grupo de WhatsApp», que abre WhatsApp con el mensaje listo para elegir el grupo.",
      "En cuanto confirmás a alguien, el aviso desaparece solo.",
    ],
    ir: { href: "/panel/agenda", texto: "Ir a Agenda" },
  },
  {
    id: "deuda", tema: "Cobros", pregunta: "¿Cómo cargo una deuda vieja o un pago que falta?",
    palabras: "deuda debe vieja meses anteriores cargar deuda falta pagar atrasado le debo",
    pasos: [
      "En «Pagos» tocá «＋ Registrar un pago o una deuda».",
      "Elegí el alumno, el tipo (cuota mensual, clase suelta u otro), el mes y el monto.",
      "En «Estado» elegí «Lo debe» y tocá «Guardar».",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "cargo-extra", tema: "Cobros", pregunta: "¿Cómo cobro algo extra a varias personas (entradas de un show, piano)?",
    palabras: "extra show entradas varias personas piano cargo grupo muestra evento",
    pasos: [
      "En «Pagos» tocá «＋ Cargo extra para varias personas».",
      "Escribí el concepto y el monto por unidad.",
      "Tildá a las personas y, si alguien lleva más de una (por ejemplo, 3 entradas), poné la cantidad.",
      "Elegí si ya lo pagaron o si lo deben, y tocá «Cargar».",
    ],
    ir: { href: "/panel/pagos", texto: "Ir a Pagos" },
  },
  {
    id: "recargo", tema: "Cobros", pregunta: "¿Cómo funciona el recargo por pagar tarde?",
    palabras: "recargo tarde vencimiento interes 10% atrasado dia 5 mora",
    pasos: [
      "La cuota vence el día que pusiste en Configuración (por ahora, el 5).",
      "Después de ese día se suma solo el recargo que configuraste (por ahora, 10 %).",
      "Los cambiás en «Configuración» → «Reglas y precios base».",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },

  // ───────── Consultas
  {
    id: "consultas", tema: "Consultas", pregunta: "¿Dónde veo las consultas que llegan por la página?",
    palabras: "consultas formulario mensajes interesados gente nueva pagina web quien escribio",
    pasos: [
      "Entrá a «Consultas»: ahí está todo lo que mandaron por el formulario.",
      "Cuando le escribís, tocá «Marcar contactada».",
      "Si empieza a tomar clases, elegí el plan y tocá «Dar acceso». Si no, «Descartar».",
      "Cada consulta nueva también te llega por mail.",
    ],
    ir: { href: "/panel/consultas", texto: "Ir a Consultas" },
  },

  // ───────── Material y grabaciones
  {
    id: "material", tema: "Material y grabaciones", pregunta: "¿Cómo le paso material a un alumno (partituras, pistas, audios)?",
    palabras: "material partitura pista audio vocalizacion pdf compartir mandar archivo youtube link",
    pasos: [
      "Entrá a «Material» y completá «Agregar material»: título, tipo y el archivo o un link (YouTube, Drive…).",
      "Tocá «Agregar».",
      "Después tocá «Asignar» y elegí a qué alumnos les aparece en su app.",
    ],
    ir: { href: "/panel/material", texto: "Ir a Material" },
  },
  {
    id: "grabaciones", tema: "Material y grabaciones", pregunta: "¿Cómo escucho y comento las grabaciones que suben los alumnos?",
    palabras: "grabaciones audio escuchar comentar devolucion subio grabacion",
    pasos: [
      "Abrí la ficha del alumno: abajo está «Grabaciones».",
      "Escuchala ahí mismo, escribí tu comentario y tocá «Enviar comentario». Al alumno le aparece en su app.",
    ],
    ir: { href: "/panel/alumnos", texto: "Ir a Alumnos" },
  },

  // ───────── Configuración
  {
    id: "precios", tema: "Configuración", pregunta: "¿Cómo cambio los precios?",
    palabras: "precio precios cambiar aumentar aumento valor cuanto cobro tarifa",
    pasos: [
      "Entrá a «Configuración» → «Precios por mes».",
      "Elegí desde qué mes rigen y escribí clase suelta, mensual 2 y mensual 4.",
      "Tocá «Guardar». Valen desde ese mes en adelante (podés cargar aumentos futuros).",
      "Se actualizan solos en la página, los términos y las cuotas nuevas.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "horarios", tema: "Configuración", pregunta: "¿Cómo cambio los horarios que ofrezco?",
    palabras: "horarios disponibles ofrezco agregar horario quitar horario dias que trabajo que puedan reservar",
    pasos: [
      "Entrá a «Configuración» → «Horarios que ofrecés».",
      "Para sumar uno, elegí día y hora y tocá «Agregar».",
      "Para sacar uno, tocá la × al lado de la hora.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "vacaciones", tema: "Configuración", pregunta: "¿Cómo cargo mis vacaciones o días que no doy clases?",
    palabras: "vacaciones me voy viaje no doy clases dias libres ausencia no estoy",
    pasos: [
      "Entrá a «Configuración» → «Días sin clases (tus vacaciones)».",
      "Elegí desde y hasta qué día, y si querés, un motivo.",
      "Tocá «Agregar». Esos días no se generan clases ni se puede reservar, y las que ya había se cancelan para que las reprogrames.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "dias-extra", tema: "Configuración", pregunta: "¿Cómo agrego un día especial con clases (por ejemplo, un sábado)?",
    palabras: "sabado domingo dia extra excepcion especial dar clases otro dia",
    pasos: [
      "Entrá a «Configuración» → «Días extra con clases».",
      "Elegí desde y hasta qué fecha, «Solo los» (por ejemplo, Sábado) y la primera y última clase.",
      "Tocá «Agregar». Esos horarios quedan libres para reservar solo en esas fechas.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "google-en-la-app", tema: "Configuración", pregunta: "¿Cómo hago para que la app vea lo que tengo en mi Google Calendar?",
    palabras: "google calendar mis eventos turnos medico gimnasio ocupado conectar sincronizar no me ofrezca horarios pisar superponer agenda personal ical",
    pasos: [
      "Entrá a «Configuración» → «Google Calendar» → «Conectar mi Google Calendar». Ahí tenés el link a la configuración de Google.",
      "En Google, a la izquierda, tocá tu nombre (en «Configuración de mis calendarios»), bajá hasta «Integrar el calendario» y copiá la «Dirección secreta en formato iCal».",
      "Pegala en la app y tocá «Conectar». Te dice cuántos eventos encontró.",
      "Desde ahí tus eventos aparecen rayados en la Agenda y en Hoy (solo los ves vos), y los alumnos no pueden reservar horarios que se pisen. Los eventos de todo el día y los marcados como «Disponible» no bloquean.",
      "Si cambiás algo en Google, en la app se ve en unos minutos.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "google-calendar", tema: "Configuración", pregunta: "¿Cómo veo mis clases en Google Calendar?",
    palabras: "google calendar calendario agenda del celular sincronizar ver clases en mi calendario gmail",
    pasos: [
      "Entrá a «Configuración» → «Google Calendar» y tocá «Copiar link».",
      "En la compu abrí calendar.google.com. A la izquierda, al lado de «Otros calendarios», tocá ＋ y elegí «Desde URL».",
      "Pegá el link y tocá «Agregar calendario». Tus clases aparecen solas, con el link de Zoom, también en el celular.",
      "Google lo actualiza cada algunas horas: si recién agendaste una clase, puede tardar un rato en aparecer ahí (en la app se ve al instante).",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "feriados", tema: "Configuración", pregunta: "¿Cómo cargo un feriado?",
    palabras: "feriado dia no laborable festivo",
    pasos: [
      "Entrá a «Configuración» → «Feriados».",
      "Elegí la fecha, escribí el nombre y tocá «Agregar». Ese día no se generan clases.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "reglas", tema: "Configuración", pregunta: "¿Cómo cambio las reglas (vencimiento, recargo, aviso para cancelar)?",
    palabras: "reglas vencimiento recargo aviso 24 horas cancelar con tiempo politica terminos",
    pasos: [
      "Entrá a «Configuración» → «Reglas y precios base».",
      "Cambiá el día de vencimiento, el recargo o las horas de aviso para cancelar.",
      "Tocá «Guardar valores». Se actualizan solos los términos y condiciones.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },
  {
    id: "mail-zoom", tema: "Configuración", pregunta: "¿Cómo sé si los mails y el Zoom funcionan?",
    palabras: "mail correo no llega zoom no funciona probar link prueba",
    pasos: [
      "Entrá a «Configuración» → «Mails y Zoom».",
      "Tocá «Enviar mail de prueba»: te tiene que llegar un mail.",
      "Tocá «Probar Zoom»: tiene que decir que funciona. Si algo falla, te dice qué pasa.",
    ],
    ir: { href: "/panel/configuracion", texto: "Ir a Configuración" },
  },

  // ───────── General
  {
    id: "tutorial", tema: "General", pregunta: "¿Cómo vuelvo a ver el recorrido de bienvenida?",
    palabras: "tutorial recorrido guia paso a paso bienvenida volver a ver explicacion",
    pasos: ["En el menú, tocá «Ver tutorial»."],
  },
  {
    id: "alumno-ve", tema: "General", pregunta: "¿Qué pueden hacer los alumnos desde su app?",
    palabras: "alumno ve app del alumno que puede hacer reservar pagar cancelar ellos",
    pasos: [
      "Ver su próxima clase y entrar a Zoom si es online.",
      "Reservar clases en los horarios libres y reprogramar o cancelar hasta 24 h antes.",
      "Pasar una clase a virtual si se va de vacaciones.",
      "Ver sus pagos y subir el comprobante de transferencia.",
      "Ver el material que les asignás y subir grabaciones para que las comentes.",
    ],
  },
  {
    id: "celular", tema: "General", pregunta: "¿La puedo usar desde el celular?",
    palabras: "celular telefono movil iphone android instalar app acceso directo pantalla de inicio",
    pasos: [
      "Sí, funciona igual en el celular y en la compu.",
      "Para tenerla como una app: abrí la página en el celular, tocá el menú del navegador (⋮ o el botón de compartir) y elegí «Agregar a pantalla de inicio».",
    ],
  },
  {
    id: "salir", tema: "General", pregunta: "¿Cómo salgo de mi cuenta o cambio la contraseña?",
    palabras: "salir cerrar sesion contraseña olvide cambiar clave password",
    pasos: [
      "Para salir: en el menú, tocá «Salir».",
      "Para cambiar la contraseña: salí, y en la pantalla de ingreso tocá «Me olvidé la contraseña». Te llega un mail para crear una nueva.",
    ],
  },
];

// ───────── Búsqueda que entiende preguntas escritas de cualquier manera

const SINONIMOS: Record<string, string> = {
  turno: "clase", turnos: "clase", clases: "clase", sesion: "clase", leccion: "clase",
  alumna: "alumno", alumnas: "alumno", alumnos: "alumno", estudiante: "alumno", chico: "alumno", chica: "alumno", nene: "alumno", nena: "alumno",
  plata: "pago", dinero: "pago", guita: "pago", pagos: "pago", pagar: "pago", pago: "pago", cobro: "pago", cobrar: "pago", cobre: "pago", cuota: "pago", cuotas: "pago",
  borrar: "cancelar", eliminar: "cancelar", suspender: "cancelar", anular: "cancelar",
  cambiar: "mover", pasar: "mover", correr: "mover", reprogramar: "mover", postergar: "mover",
  agendar: "agendar", anotar: "agendar", reservar: "agendar", crear: "agendar", poner: "agendar", sumar: "agregar", cargar: "agregar",
  zoom: "virtual", online: "virtual", videollamada: "virtual",
  precio: "precio", precios: "precio", tarifa: "precio", valor: "precio", aumento: "precio", aumentar: "precio",
  horario: "horario", horarios: "horario", hora: "horario", horas: "horario",
  vacaciones: "vacaciones", viaje: "vacaciones", viajo: "vacaciones",
  mail: "mail", correo: "mail", email: "mail", gmail: "mail",
  celu: "celular", telefono: "celular", movil: "celular",
};

const VACIAS = new Set("como hago para que donde puedo quiero se lo la el los las un una de del a al en y o con por mi me le les yo tengo hay es esta esto eso cuando cual qué cómo".split(" "));

export function normalizar(texto: string) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").replace(/\s+/g, " ").trim();
}

function palabrasClave(texto: string) {
  return normalizar(texto).split(" ").filter((p) => p.length > 1 && !VACIAS.has(p)).map((p) => SINONIMOS[p] ?? p);
}

/** Raíz de una palabra: saca terminaciones comunes ("cancelo", "cancelar", "cancela" → "cancel"). */
function raiz(p: string) {
  return p.length > 5 ? p.replace(/(amos|emos|imos|ando|endo|ar|er|ir|as|es|os|o|a|e)$/, "") : p;
}

/** Distancia de edición (con letras intercambiadas) para tolerar errores de tipeo ("cancleo" ≈ "cancelo"). */
function distancia(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

function parecidas(a: string, b: string) {
  if (a === b) return true;
  const ra = raiz(a), rb = raiz(b);
  if (ra === rb) return true;
  if (Math.min(ra.length, rb.length) < 4) return false;
  return distancia(ra, rb) <= (Math.min(ra.length, rb.length) >= 6 ? 2 : 1);
}

const INDICE = AYUDA.map((a) => ({
  a,
  titulo: palabrasClave(a.pregunta + " " + a.palabras),
  cuerpo: palabrasClave(a.pasos.join(" ")),
}));

export function buscarAyuda(consulta: string, max = 5): Ayuda[] {
  const q = palabrasClave(consulta);
  if (!q.length) return [];
  return INDICE.map(({ a, titulo, cuerpo }) => {
    let puntos = 0;
    for (const p of q) {
      if (titulo.some((t) => t === p)) puntos += 3;
      else if (titulo.some((t) => parecidas(t, p))) puntos += 2;
      else if (cuerpo.some((t) => t === p || parecidas(t, p))) puntos += 1;
    }
    return { a, puntos: puntos / Math.sqrt(q.length) };
  })
    .filter((r) => r.puntos >= 1.5)
    .sort((x, y) => y.puntos - x.puntos)
    .slice(0, max)
    .map((r) => r.a);
}
