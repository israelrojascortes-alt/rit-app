import Link from "next/link";
import { Shell } from "@/components/Shell";

export const metadata = { title: "Manual de uso" };

type Seccion = { id: string; titulo: string; para: string; pasos?: string[]; notas?: string[]; enlace?: { href: string; texto: string } };

const SECCIONES: Seccion[] = [
  {
    id: "inicio",
    titulo: "Antes de empezar",
    para: "Todos",
    pasos: [
      "Abra rit-app.vercel.app en el navegador del celular (Chrome en Android, Safari en iPhone).",
      "Use los datos móviles del celular: la red corporativa de Codelco bloquea este sitio durante el piloto.",
      "Opcional: toque «Instalar app» (arriba a la derecha) o, en iPhone, Compartir → «Agregar a inicio». Queda como un ícono más en el teléfono.",
      "Abra la app al menos una vez con señal: así queda guardada y podrá llenar la RIT aunque después se corte la conexión.",
    ],
    notas: ["Durante el piloto use solo datos de prueba o los mínimos necesarios: el panel es visible para cualquiera que tenga el enlace."],
  },
  {
    id: "practica",
    titulo: "Practicar sin guardar",
    para: "Supervisores nuevos",
    pasos: [
      "En Inicio toque «Practicar (no se guarda)».",
      "Verá una franja amarilla: «Modo práctica · esta RIT no se guarda».",
      "Llene la RIT como si fuera real (también puede proyectarla en la sala).",
      "Toque «Revisar práctica»: la app le muestra lo que falta, igual que en una RIT real.",
      "Si está completa aparece «¡Práctica completa!». No queda registrada ni aparece en el panel. Desde ahí puede practicar otra vez o pasar a una RIT real.",
    ],
    enlace: { href: "/rit/nueva?prueba=1", texto: "Ir a practicar" },
  },
  {
    id: "llenar",
    titulo: "Llenar una RIT",
    para: "Supervisor a cargo",
    pasos: [
      "Toque «Nueva RIT».",
      "1 · Identificación: fecha, turno (A o B), gerencia, superintendencia, área, supervisor y N.º de asistentes. Las listas muestran sugerencias; si no encuentra la suya, escríbala.",
      "2 · Marque los riesgos de fatalidad (RF) presentes en el turno. Si en el turno no hay ninguno, marque «N/A · No aplica Riesgo de Fatalidad»: esa opción es excluyente, al marcarla se sueltan los RF marcados.",
      "3 · Registre las actividades del turno (hasta 6). Para cada una responda SÍ, NO o N/A a los 4 ítems de preparación (instructivos/PTS, materiales, herramientas, EPP). N/A es para lo que no corresponde a esa actividad; solo los NO marcan la actividad como no preparada.",
      "En cada actividad agregue el análisis de riesgo: RF, evento top, consecuencia y controles críticos verificados. Al elegir un RF en el análisis, se marca solo en el punto 2. Si la actividad no tiene RF asociado, elija «N/A · No aplica RF». Además de los controles del catálogo puede escribir controles propios de terreno y agregarlos con el botón Agregar.",
      "4 y 5 · Aportes a la gestión de riesgos y reconocimientos (el último día del turno).",
      "Arriba ve la cartilla en vivo, enfocada en lo que está escribiendo. «Ver cartilla» la muestra completa.",
      "Toque «Enviar RIT». Si falta algo, la app se lo indica en rojo arriba del formulario.",
    ],
    notas: [
      "Lo que escribe se guarda como borrador en el celular: si se cierra la app, al volver sigue ahí.",
      "«Limpiar» borra el borrador y deja el formulario en blanco.",
      "Si una actividad tiene algún NO en la preparación, no se ejecuta hasta corregirlo.",
    ],
    enlace: { href: "/rit/nueva", texto: "Ir a Nueva RIT" },
  },
  {
    id: "empresa",
    titulo: "Empresa, contrato y servicio",
    para: "Supervisor a cargo",
    pasos: [
      "Elija primero el N.º de contrato o subcontrato: la app completa sola la empresa, gerencia, superintendencia y servicio del contrato.",
      "O elija la empresa: si tiene un solo contrato, la app lo propone.",
      "Personal propio: en Empresa elija CODELCO. El contrato queda como «No aplica».",
      "Subcontratos: aparecen con código SC (subcontrato) o SE (SSEE), por ejemplo SC05-4600031247, e indican de qué empresa principal son.",
      "Si se equivocó, toque «Borrar» junto a la empresa: se limpian empresa, contrato y servicio. Al borrar o cambiar la empresa, también se quita lo que se había completado solo.",
    ],
  },
  {
    id: "proyectar",
    titulo: "Proyectar la RIT en la sala",
    para: "Supervisor + pantalla de la sala",
    pasos: [
      "En el computador del proyector o la TV abra rit-app.vercel.app/vivo y toque «Iniciar proyección y mostrar QR».",
      "Toque «Pantalla completa».",
      "El supervisor escanea el QR con la cámara del celular: se abre Nueva RIT conectada a esa pantalla.",
      "A medida que escribe, la cartilla se ve en grande y se marca en naranjo la parte que está llenando.",
      "Al enviar la RIT (o tocar «Detener proyección»), la pantalla queda libre para la siguiente cuadrilla.",
      "«← Volver» e «Inicio» (arriba a la izquierda) salen de la proyección.",
    ],
    notas: [
      "Solo una persona puede modificar la RIT en cada pantalla: el primer celular que escanea el QR. Si otro celular escanea, recibe el aviso «Esta pantalla ya está conectada a otro celular» y puede seguir llenando su RIT sin proyectarla.",
      "Sin cámara: en el celular toque «Proyectar» → escriba el código de 6 letras que muestra la pantalla → «Conectar».",
      "Si la pantalla quedó tomada por alguien que se fue, inicie una proyección nueva (otro QR). Igual se libera sola tras 20 minutos sin cambios.",
      "Pueden proyectar varias salas al mismo tiempo: cada pantalla tiene su propio código.",
    ],
    enlace: { href: "/vivo", texto: "Ir a En vivo" },
  },
  {
    id: "sinred",
    titulo: "Sin señal en terreno",
    para: "Supervisor a cargo",
    pasos: [
      "Llene la RIT normalmente; la app funciona sin conexión si se abrió antes con señal.",
      "Al tocar «Enviar RIT» sin señal, queda guardada en el celular con el aviso «RIT guardada en este equipo».",
      "Cuando vuelve la señal se envía sola. También puede tocar «Enviar ahora» en la franja de pendientes.",
    ],
    notas: ["No borre los datos del navegador ni desinstale la app mientras tenga RIT pendientes.", "La proyección, el panel y la configuración necesitan conexión."],
  },
  {
    id: "descargar",
    titulo: "Descargar la cartilla y los datos",
    para: "Supervisores y GSSO",
    pasos: [
      "Después de enviar, la app abre el detalle de la RIT. Toque «Cartilla PDF» y luego «Descargar PDF / Imprimir»; en el diálogo elija «Guardar como PDF» (A3 horizontal).",
      "Para cualquier RIT anterior: Panel GSSO → «Ver» en la fila → «Cartilla PDF».",
      "Para todas las RIT: en el Panel GSSO toque «Exportar Excel». Respeta los filtros aplicados.",
    ],
  },
  {
    id: "panel",
    titulo: "Panel GSSO",
    para: "GSSO y jefaturas",
    pasos: [
      "Filtre por fechas, turno, gerencia y empresa colaboradora (EECC).",
      "Revise los indicadores, los RF más declarados, las actividades no preparadas y el gráfico de RIT por EECC (toque una barra para filtrar esa empresa).",
      "Abra cualquier RIT con «Ver».",
      "Si el administrador activó la demostración, arriba aparece «Datos reales / Demostración». La demostración se marca en amarillo y sus datos son ficticios.",
    ],
    enlace: { href: "/panel", texto: "Ir al panel" },
  },
  {
    id: "eliminar",
    titulo: "Eliminar una RIT enviada",
    para: "Todos",
    pasos: [
      "Si una RIT quedó repetida o con datos equivocados, ábrala desde el panel con «Ver» y baje hasta «Eliminar esta RIT».",
      "Toque «Solicitar eliminación», escriba su nombre y el motivo, y envíe. La RIT se mantiene en el panel: solo la GSSO puede eliminarla.",
      "La solicitud le llega a la GSSO. Si quiere avisar además por correo, al enviar aparece un enlace que abre el correo a RT_GERSEGURSALUDOCUP@codelco.cl con los datos ya escritos.",
      "Mientras la solicitud espera aprobación, en la RIT queda la marca «Hay una solicitud de eliminación esperando aprobación».",
    ],
  },
  {
    id: "config",
    titulo: "Administrador: listas, eliminación y demostración",
    para: "Solo administrador",
    pasos: [
      "Abra rit-app.vercel.app/admin (o «Acceso administrador» al pie de la portada) e ingrese usuario y clave.",
      "Con la sesión iniciada aparecen las pestañas «Configuración» y «Administrador». El resto de los usuarios no las ve.",
      "Configurar listas: elija gerencias, superintendencias, empresas o contratos para buscar, agregar o quitar. Para actualizar todo de una vez suba el Excel «Dotaciones acreditadas» (contratos acreditados y subcontratos SC/SE, sin datos de trabajadores).",
      "Solicitudes de eliminación: arriba quedan las que esperan aprobación, con la RIT, quién la pide y el motivo. «Aprobar y eliminar» la saca del panel y del Excel; «Rechazar» la mantiene. En el Panel GSSO aparece un aviso cuando hay solicitudes pendientes.",
      "Eliminar una RIT: puede eliminarla usted mismo con el número de la RIT y el motivo, o desde la propia RIT con «Eliminar esta RIT». Las eliminadas quedan listadas y se pueden restaurar.",
      "Panel de demostración: «Activar demostración» crea RIT ficticias con las listas y agrega en el Panel GSSO el selector «Datos reales / Demostración». «Desactivar» lo oculta.",
      "Antes de partir el piloto puede borrar las RIT de prueba con «Borrar todas las RIT reales» (escribiendo BORRAR). No se puede deshacer.",
      "Al terminar, toque «Salir del modo administrador». La sesión dura 12 horas.",
    ],
    enlace: { href: "/admin", texto: "Ir a Acceso administrador" },
  },
];

const PROBLEMAS: [string, string][] = [
  ["No abre la página.", "Desactive el Wi‑Fi corporativo y use datos móviles."],
  ["La pantalla de la sala dice «Esperando al celular…».", "Nadie ha escaneado el QR aún, o el celular no tiene señal. Vuelva a escanear."],
  ["Mi celular dice que la pantalla está conectada a otro celular.", "Otra persona ya la tomó. Pídale que envíe su RIT o detenga la proyección, o inicie una proyección nueva en la pantalla."],
  ["Envié la RIT pero no aparece en el panel.", "Revise si quedó como pendiente (franja arriba). Se enviará al volver la señal. Las RIT de práctica nunca aparecen."],
  ["Me pide usuario y clave.", "Solo Configuración y Administrador son para el administrador. Para llenar RIT y ver el panel no se necesita clave."],
  ["Envié una RIT equivocada.", "Ábrala en el panel con «Ver» y use «Solicitar eliminación». La elimina la GSSO después de revisar el motivo."],
];

export default function Manual() {
  return (
    <Shell eyebrow="Guía rápida para el piloto" title="Manual de uso de la app RIT">
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Contenido del manual" className="card lg:sticky lg:top-4">
          <p className="eyebrow mb-2">Contenido</p>
          <ol className="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-1">
            {SECCIONES.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex gap-2 rounded-md px-2 py-1.5 font-semibold text-grafito hover:bg-grafito-claro">
                  <span className="text-naranjo">{i + 1}.</span>
                  {s.titulo}
                </a>
              </li>
            ))}
            <li>
              <a href="#problemas" className="flex gap-2 rounded-md px-2 py-1.5 font-semibold text-grafito hover:bg-grafito-claro">
                <span className="text-naranjo">?</span>Problemas frecuentes
              </a>
            </li>
          </ol>
        </nav>

        <div className="space-y-5">
          {SECCIONES.map((s, i) => (
            <section key={s.id} id={s.id} className="card scroll-mt-4">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="section-title text-lg">
                  {i + 1}. {s.titulo}
                </h2>
                <span className="rounded-full bg-grafito-claro px-2.5 py-0.5 text-xs font-semibold text-grafito-medio">{s.para}</span>
              </div>
              {s.pasos && (
                <ol className="space-y-2.5">
                  {s.pasos.map((p, k) => (
                    <li key={k} className="flex gap-3 text-[15px]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-naranjo text-xs font-bold text-white">{k + 1}</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ol>
              )}
              {s.notas && (
                <ul className="mt-4 space-y-1.5 rounded-lg border-l-4 border-naranjo bg-naranjo-claro/60 p-3 text-sm text-grafito">
                  {s.notas.map((n, k) => (
                    <li key={k}>• {n}</li>
                  ))}
                </ul>
              )}
              {s.enlace && (
                <Link href={s.enlace.href} className="btn-ghost mt-4 inline-flex">
                  {s.enlace.texto} →
                </Link>
              )}
            </section>
          ))}

          <section id="problemas" className="card scroll-mt-4">
            <h2 className="section-title mb-3 text-lg">Problemas frecuentes</h2>
            <dl className="divide-y divide-grafito-linea">
              {PROBLEMAS.map(([p, r]) => (
                <div key={p} className="py-3 text-[15px]">
                  <dt className="font-bold">{p}</dt>
                  <dd className="text-grafito-medio">{r}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </Shell>
  );
}
