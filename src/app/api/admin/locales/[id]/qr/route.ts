import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

function generarCodigoQrUnico(): string {
  return `qr-${crypto.randomBytes(4).toString("hex")}`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  if (session.rol !== "SUPERADMIN") {
    return NextResponse.json(
      { error: "Solo el Superadministrador puede administrar el QR único." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const accion =
      typeof body?.accion === "string" ? body.accion.trim().toUpperCase() : "";

    if (!["ACTIVAR", "DESACTIVAR", "REGENERAR"].includes(accion)) {
      return NextResponse.json(
        { error: "Acción inválida. Usa ACTIVAR, DESACTIVAR o REGENERAR." },
        { status: 400 }
      );
    }

    const local = await db.local.findUnique({
      where: { id },
      select: { id: true, nombre: true, codigoQr: true, accesoQrActivo: true },
    });

    if (!local) {
      return NextResponse.json(
        { error: "Local no encontrado." },
        { status: 404 }
      );
    }

    if (accion === "DESACTIVAR") {
      const actualizado = await db.local.update({
        where: { id },
        data: { accesoQrActivo: false },
        select: { id: true, codigoQr: true, accesoQrActivo: true },
      });
      return NextResponse.json({ ok: true, local: actualizado });
    }

    if (accion === "ACTIVAR") {
      // Si ya tenía código único, lo conserva; solo lo genera si es la primera vez
      const codigoFinal = local.codigoQr ?? generarCodigoQrUnico();
      const actualizado = await db.local.update({
        where: { id },
        data: { accesoQrActivo: true, codigoQr: codigoFinal },
        select: { id: true, codigoQr: true, accesoQrActivo: true },
      });
      return NextResponse.json({ ok: true, local: actualizado });
    }

    // accion === "REGENERAR": revoca el QR anterior al reemplazar el código
    const nuevoCodigo = generarCodigoQrUnico();
    const actualizado = await db.local.update({
      where: { id },
      data: { accesoQrActivo: true, codigoQr: nuevoCodigo },
      select: { id: true, codigoQr: true, accesoQrActivo: true },
    });

    return NextResponse.json({ ok: true, local: actualizado });
  } catch (error) {
    console.error("Error en POST /api/admin/locales/[id]/qr:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el código QR del local." },
      { status: 500 }
    );
  }
}