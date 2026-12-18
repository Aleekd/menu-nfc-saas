import { redirect } from "next/navigation";
import { Layers, ShieldCheck, Store } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const instant = false;

const ROL_INFO = {
  SUPERADMIN: {
    titulo: "Superadministrador",
    descripcion: "Acceso completo a la plataforma",
  },
  ADMINISTRADOR: {
    titulo: "Administrador / Dueño",
    descripcion: "Control de Dashboard y edición del menú",
  },
  GERENTE: {
    titulo: "Gerente de turno",
    descripcion: "Control operativo rápido de disponibilidad",
  },
} as const;

const ESTADO_BADGE = {
  ACTIVA: {
    texto: "ACTIVA",
    clases: "bg-[#0A2615] text-[#4ADE80]",
    punto: "bg-[#4ADE80]",
  },
  PERIODO_GRACIA: {
    texto: "PERIODO DE GRACIA",
    clases: "bg-amber-950/70 text-amber-400",
    punto: "bg-amber-400",
  },
  SUSPENDIDA: {
    texto: "SUSPENDIDA",
    clases: "bg-[#2A1215] text-[#FCA5A5]",
    punto: "bg-[#FCA5A5]",
  },
} as const;

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const rolInfo = ROL_INFO[session.rol];

  // Si es usuario de un local, consultamos su suscripción real en Supabase
  let localData: {
    nombre: string;
    slug: string;
    estadoSuscripcion: "ACTIVA" | "PERIODO_GRACIA" | "SUSPENDIDA";
    diasRestantes: number;
  } | null = null;

  let resumenGlobal: { totalLocales: number; totalStickers: number } | null =
    null;

  if (session.localId) {
    const local = await db.local.findUnique({
      where: { id: session.localId },
      select: {
        nombre: true,
        slug: true,
        estadoSuscripcion: true,
        fechaVencimiento: true,
      },
    });

    if (local) {
      const diffMs = local.fechaVencimiento.getTime() - Date.now();
      const diasRestantes = Math.max(
        0,
        Math.ceil(diffMs / (1000 * 60 * 60 * 24))
      );
      localData = {
        nombre: local.nombre,
        slug: local.slug,
        estadoSuscripcion: local.estadoSuscripcion,
        diasRestantes,
      };
    }
  } else {
    const [totalLocales, totalStickers] = await Promise.all([
      db.local.count(),
      db.stickerNfc.count(),
    ]);
    resumenGlobal = { totalLocales, totalStickers };
  }

  const badge = localData
    ? ESTADO_BADGE[localData.estadoSuscripcion]
    : ESTADO_BADGE.ACTIVA;

  return (
    <>
      {/* Fila de 3 tarjetas de estado */}
      <section
        aria-label="Estado general de la cuenta"
        className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3"
      >
        {/* Tarjeta 1: Local activo o Plataforma Global */}
        <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-6">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] leading-[18px] font-medium text-[#A1A1AA]">
              {localData ? "Local activo" : "Ámbito de control"}
            </span>
            <Store
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-6 font-semibold tracking-[-0.25px] text-[#FAFAFA]">
              {localData ? localData.nombre : "Plataforma Global"}
            </p>
            <p className="text-xs leading-4 text-[#7C7C84]">
              {localData ? (
                <>
                  Slug:{" "}
                  <span className="font-mono text-xs text-[#A1A1AA]">
                    {localData.slug}
                  </span>
                </>
              ) : (
                `${resumenGlobal?.totalLocales ?? 0} local(es) registrado(s)`
              )}
            </p>
          </div>
        </article>

        {/* Tarjeta 2: Rol de sesión */}
        <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-6">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] leading-[18px] font-medium text-[#A1A1AA]">
              Rol de sesión
            </span>
            <ShieldCheck
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-6 font-semibold tracking-[-0.25px] text-[#FAFAFA]">
              {rolInfo.titulo}
            </p>
            <p className="text-xs leading-4 text-[#A1A1AA]">
              {rolInfo.descripcion}
            </p>
          </div>
        </article>

        {/* Tarjeta 3: Estado de suscripción o Resumen NFC */}
        <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-6">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] leading-[18px] font-medium text-[#A1A1AA]">
              {localData ? "Estado de suscripción" : "Inventario NFC"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs leading-4 font-medium ${badge.clases}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${badge.punto}`}
              />
              {localData ? badge.texto : "EN LÍNEA"}
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-6 font-semibold tracking-[-0.25px] text-[#FAFAFA] tabular-nums">
              {localData
                ? `${localData.diasRestantes} días restantes`
                : `${resumenGlobal?.totalStickers ?? 0} stickers totales`}
            </p>
            <p className="text-xs leading-4 text-[#A1A1AA]">
              {localData
                ? "Vigencia calculada desde Supabase"
                : "Base de datos conectada y sincronizada"}
            </p>
          </div>
        </article>
      </section>

      {/* Contenedor limpio: Espacio de trabajo */}
      <section
        aria-label="Espacio de trabajo"
        className="flex min-h-64 flex-col items-start justify-center gap-2 rounded-2xl border border-[#27272A] bg-[#111113] p-6 sm:p-8"
      >
        <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#18181B] text-[#A1A1AA]">
          <Layers aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        </div>
        <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.15px] text-[#FAFAFA]">
          Espacio de trabajo
        </h2>
        <p className="max-w-prose text-sm leading-5 text-[#A1A1AA] text-pretty">
          Aquí cargarán los controles rápidos del Dashboard: buscador de
          productos e interruptores en tiempo real para prender o apagar
          disponibilidad durante el turno.
        </p>
      </section>
    </>
  );
}