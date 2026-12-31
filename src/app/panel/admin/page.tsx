import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluarSuscripcion } from "@/lib/subscription";
import {
  SuperadminConsole,
  type LocalAdminItem,
  type StickerAdminItem,
} from "@/components/panel/SuperadminConsole";

export const instant = false;

export default async function SuperadminPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  // Protección estricta en servidor (solo SUPERADMIN)
  if (session.rol !== "SUPERADMIN") {
    redirect("/panel");
  }

  const [localesRaw, stickersRaw] = await Promise.all([
    db.local.findMany({
      orderBy: { creadoEn: "desc" },
      include: {
        usuarios: {
          orderBy: { rol: "asc" },
          select: {
            id: true,
            username: true,
            rol: true,
            tokenVersion: true,
            activo: true,
          },
        },
        stickers: {
          orderBy: { creadoEn: "desc" },
          select: {
            id: true,
            codigoSlug: true,
            estado: true,
            tipoAsignacion: true,
          },
        },
      },
    }),
    db.stickerNfc.findMany({
      orderBy: { creadoEn: "desc" },
      include: {
        local: {
          select: { id: true, nombre: true, slug: true },
        },
      },
    }),
  ]);

  const locales: LocalAdminItem[] = localesRaw.map((local) => {
    const resumen = evaluarSuscripcion(
      local.fechaVencimiento,
      local.estadoSuscripcion,
    );

    return {
      id: local.id,
      nombre: local.nombre,
      slug: local.slug,
      plantillaMenu: local.plantillaMenu,
      accesoQrActivo: local.accesoQrActivo,
      codigoQr: local.codigoQr,
      estadoEfectivo: resumen.estadoEfectivo,
      etiquetaTiempo: resumen.etiquetaTiempo,
      fechaVencimientoIso: local.fechaVencimiento.toISOString(),
      stickersContratados: local.stickersContratados,
      repuestosGratuitosTotales: local.repuestosGratuitosTotales,
      repuestosGratuitosUsados: local.repuestosGratuitosUsados,
      usuarios: local.usuarios,
      stickers: local.stickers,
    };
  });

  const stickers: StickerAdminItem[] = stickersRaw.map((st) => ({
    id: st.id,
    codigoSlug: st.codigoSlug,
    estado: st.estado,
    tipoAsignacion: st.tipoAsignacion,
    localId: st.localId,
    localNombre: st.local?.nombre ?? null,
    localSlug: st.local?.slug ?? null,
  }));

  return <SuperadminConsole locales={locales} stickers={stickers} />;
}
