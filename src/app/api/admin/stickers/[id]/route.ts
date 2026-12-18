import { NextResponse } from "next/server";
import type { TipoAsignacionSticker } from "@prisma/client";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.rol !== "SUPERADMIN") {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const accion = body?.accion;

    const sticker = await db.stickerNfc.findUnique({ where: { id } });
    if (!sticker) {
      return NextResponse.json(
        { error: "Sticker NFC no encontrado." },
        { status: 404 }
      );
    }

    // Acción 1: Desactivar sticker dañado o perdido sin borrarlo (RN-11)
    if (accion === "DESACTIVAR") {
      if (sticker.estado === "DESACTIVADO") {
        return NextResponse.json(
          { error: "Este sticker ya está desactivado." },
          { status: 400 }
        );
      }

      const actualizado = await db.stickerNfc.update({
        where: { id },
        data: { estado: "DESACTIVADO" },
      });

      return NextResponse.json({ ok: true, sticker: actualizado });
    }

    // Acción 2: Asignar sticker desde stock a un local
    if (accion === "ASIGNAR") {
      const localId = typeof body?.localId === "string" ? body.localId : "";
      const tipoAsignacion = body?.tipoAsignacion as TipoAsignacionSticker;

      if (sticker.estado !== "DISPONIBLE_STOCK") {
        return NextResponse.json(
          { error: "Solo se pueden asignar stickers en estado DISPONIBLE_STOCK." },
          { status: 400 }
        );
      }

      if (
        !localId ||
        !["CONTRATADO", "REPUESTO_GRATIS", "REPUESTO_EXTRA"].includes(
          tipoAsignacion
        )
      ) {
        return NextResponse.json(
          { error: "Datos de asignación incompletos o inválidos." },
          { status: 400 }
        );
      }

      const local = await db.local.findUnique({
        where: { id: localId },
        select: {
          id: true,
          repuestosGratuitosTotales: true,
          repuestosGratuitosUsados: true,
        },
      });

      if (!local) {
        return NextResponse.json(
          { error: "Local destino no encontrado." },
          { status: 404 }
        );
      }

      // Política de 3 repuestos gratuitos (RN-12 / EL-09)
      if (
        tipoAsignacion === "REPUESTO_GRATIS" &&
        local.repuestosGratuitosUsados >= local.repuestosGratuitosTotales
      ) {
        return NextResponse.json(
          {
            error:
              "Este local ya agotó sus 3 repuestos gratuitos. Asígnalo como REPUESTO_EXTRA.",
          },
          { status: 400 }
        );
      }

      const resultado = await db.$transaction(async (tx) => {
        const stickerActualizado = await tx.stickerNfc.update({
          where: { id },
          data: {
            localId,
            tipoAsignacion,
            estado: "ASIGNADO",
          },
        });

        if (tipoAsignacion === "REPUESTO_GRATIS") {
          await tx.local.update({
            where: { id: localId },
            data: { repuestosGratuitosUsados: { increment: 1 } },
          });
        }

        return stickerActualizado;
      });

      return NextResponse.json({ ok: true, sticker: resultado });
    }

    return NextResponse.json({ error: "Acción no reconocida." }, { status: 400 });
  } catch (error) {
    console.error("Error en PATCH /api/admin/stickers/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el sticker." },
      { status: 500 }
    );
  }
}