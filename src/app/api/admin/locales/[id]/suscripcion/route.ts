import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { calcularNuevaFechaVencimiento } from "@/lib/subscription";

export async function POST(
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
    const meses = Number(body?.meses);

    if (!Number.isInteger(meses) || meses < 1 || meses > 36) {
      return NextResponse.json(
        { error: "Indica una cantidad válida de meses (1 a 36)." },
        { status: 400 }
      );
    }

    const local = await db.local.findUnique({
      where: { id },
      select: { id: true, fechaVencimiento: true },
    });

    if (!local) {
      return NextResponse.json(
        { error: "Local no encontrado." },
        { status: 404 }
      );
    }

    const nuevaFecha = calcularNuevaFechaVencimiento(
      local.fechaVencimiento,
      meses
    );

    const actualizado = await db.local.update({
      where: { id },
      data: {
        fechaVencimiento: nuevaFecha,
        estadoSuscripcion: "ACTIVA",
      },
      select: {
        id: true,
        nombre: true,
        fechaVencimiento: true,
        estadoSuscripcion: true,
      },
    });

    return NextResponse.json({ ok: true, local: actualizado });
  } catch (error) {
    console.error("Error en POST /api/admin/locales/[id]/suscripcion:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la suscripción." },
      { status: 500 }
    );
  }
}