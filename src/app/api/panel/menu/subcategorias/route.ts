import { NextResponse } from "next/server";
import type { TipoImagenCategoria } from "@prisma/client";
import { db } from "@/lib/db";
import { requireMenuEditor } from "@/lib/panel-auth";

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
    const categoriaId =
      typeof body?.categoriaId === "string" ? body.categoriaId.trim() : "";
    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const tipoRaw = body?.tipoImagenDefault;
    const orden =
      body?.orden !== undefined && Number.isInteger(Number(body.orden))
        ? Number(body.orden)
        : 0;
    const activa = typeof body?.activa === "boolean" ? body.activa : true;

    if (!categoriaId || !nombre || nombre.length > 60) {
      return NextResponse.json(
        { error: "Categoría padre y nombre (máx. 60 caracteres) son obligatorios." },
        { status: 400 }
      );
    }

    let tipoImagenDefault: TipoImagenCategoria | null = null;
    if (tipoRaw !== null && tipoRaw !== undefined && tipoRaw !== "") {
      if (!TIPOS_IMAGEN.includes(tipoRaw)) {
        return NextResponse.json(
          { error: "Tipo de imagen por defecto inválido." },
          { status: 400 }
        );
      }
      tipoImagenDefault = tipoRaw;
    }

    // Validamos que la categoría padre exista y pertenezca al mismo local (RN-07)
    const whereCat =
      auth.session.rol === "SUPERADMIN"
        ? { id: categoriaId }
        : { id: categoriaId, localId: auth.session.localId as string };

    const categoriaPadre = await db.categoria.findFirst({
      where: whereCat,
      select: { id: true, localId: true },
    });

    if (!categoriaPadre) {
      return NextResponse.json(
        { error: "Categoría padre no encontrada en este local." },
        { status: 404 }
      );
    }

    const subcategoria = await db.subcategoria.create({
      data: {
        localId: categoriaPadre.localId,
        categoriaId: categoriaPadre.id,
        nombre,
        tipoImagenDefault,
        orden,
        activa,
      },
    });

    return NextResponse.json({ ok: true, subcategoria }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/panel/menu/subcategorias:", error);
    return NextResponse.json(
      { error: "No se pudo crear la subcategoría." },
      { status: 500 }
    );
  }
}