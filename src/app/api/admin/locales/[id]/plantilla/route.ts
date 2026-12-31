import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const SLUG_PLANTILLA_REGEX = /^[a-z0-9-]{2,50}$/;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  // Solo SUPERADMIN puede asignar o cambiar la plantilla de un negocio
  if (session.rol !== "SUPERADMIN") {
    return NextResponse.json(
      { error: "No tienes permisos para cambiar la plantilla del menú." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const plantillaMenu =
      typeof body?.plantillaMenu === "string"
        ? body.plantillaMenu.trim().toLowerCase()
        : "";

    if (!SLUG_PLANTILLA_REGEX.test(plantillaMenu)) {
      return NextResponse.json(
        {
          error:
            "Clave de plantilla inválida. Usa solo minúsculas, números y guiones (ej. bar-restaurante, cafeteria o custom-mi-bar).",
        },
        { status: 400 }
      );
    }

    const existe = await db.local.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existe) {
      return NextResponse.json(
        { error: "Local no encontrado." },
        { status: 404 }
      );
    }

    const actualizado = await db.local.update({
      where: { id },
      data: { plantillaMenu },
      select: { id: true, slug: true, nombre: true, plantillaMenu: true },
    });

    return NextResponse.json({ ok: true, local: actualizado });
  } catch (error) {
    console.error("Error en PATCH /api/admin/locales/[id]/plantilla:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la plantilla del negocio." },
      { status: 500 }
    );
  }
}