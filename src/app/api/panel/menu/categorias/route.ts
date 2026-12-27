import { NextResponse } from "next/server";
import type { TipoImagenCategoria } from "@prisma/client";
import { db } from "@/lib/db";
import { requireMenuEditor, resolveTargetLocalId } from "@/lib/panel-auth";

const TIPOS_IMAGEN: TipoImagenCategoria[] = [
  "COMIDA",
  "ENTRADAS",
  "BEBIDAS",
  "POSTRES",
];

export async function POST(request: Request) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const localId = resolveTargetLocalId(auth.session, body?.localId);
    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const tipoImagenDefault = body?.tipoImagenDefault as TipoImagenCategoria;
    const orden =
      body?.orden !== undefined && Number.isInteger(Number(body.orden))
        ? Number(body.orden)
        : 0;
    const activa = typeof body?.activa === "boolean" ? body.activa : true;

    if (!localId) {
      return NextResponse.json(
        { error: "Debes indicar el local destino." },
        { status: 400 }
      );
    }

    if (!nombre || nombre.length > 60) {
      return NextResponse.json(
        { error: "El nombre de la categoría es obligatorio (máx. 60 caracteres)." },
        { status: 400 }
      );
    }

    if (!TIPOS_IMAGEN.includes(tipoImagenDefault)) {
      return NextResponse.json(
        {
          error:
            "Selecciona una imagen por defecto válida (COMIDA, ENTRADAS, BEBIDAS o POSTRES).",
        },
        { status: 400 }
      );
    }

    const categoria = await db.categoria.create({
      data: {
        localId,
        nombre,
        tipoImagenDefault,
        orden,
        activa,
      },
    });

    return NextResponse.json({ ok: true, categoria }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/panel/menu/categorias:", error);
    return NextResponse.json(
      { error: "No se pudo crear la categoría." },
      { status: 500 }
    );
  }
}