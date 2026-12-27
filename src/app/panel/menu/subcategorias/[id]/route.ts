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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const whereScope =
      auth.session.rol === "SUPERADMIN"
        ? { id }
        : { id, localId: auth.session.localId as string };

    const existente = await db.subcategoria.findFirst({ where: whereScope });
    if (!existente) {
      return NextResponse.json(
        { error: "Subcategoría no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const dataUpdate: {
      nombre?: string;
      categoriaId?: string;
      tipoImagenDefault?: TipoImagenCategoria | null;
      orden?: number;
      activa?: boolean;
    } = {};

    if (body?.nombre !== undefined) {
      const nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
      if (!nombre || nombre.length > 60) {
        return NextResponse.json(
          { error: "El nombre debe tener entre 1 y 60 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.nombre = nombre;
    }

    if (body?.categoriaId !== undefined) {
      const nuevaCat = await db.categoria.findFirst({
        where: { id: String(body.categoriaId), localId: existente.localId },
        select: { id: true },
      });
      if (!nuevaCat) {
        return NextResponse.json(
          { error: "La categoría destino no pertenece a este local." },
          { status: 400 }
        );
      }
      dataUpdate.categoriaId = nuevaCat.id;
    }

    if (body?.tipoImagenDefault !== undefined) {
      if (body.tipoImagenDefault === null || body.tipoImagenDefault === "") {
        dataUpdate.tipoImagenDefault = null;
      } else if (TIPOS_IMAGEN.includes(body.tipoImagenDefault)) {
        dataUpdate.tipoImagenDefault = body.tipoImagenDefault;
      } else {
        return NextResponse.json(
          { error: "Tipo de imagen por defecto inválido." },
          { status: 400 }
        );
      }
    }

    if (body?.orden !== undefined) {
      const orden = Number(body.orden);
      if (!Number.isInteger(orden)) {
        return NextResponse.json(
          { error: "El orden debe ser un número entero." },
          { status: 400 }
        );
      }
      dataUpdate.orden = orden;
    }

    if (typeof body?.activa === "boolean") {
      dataUpdate.activa = body.activa;
    }

    const subcategoria = await db.subcategoria.update({
      where: { id: existente.id },
      data: dataUpdate,
    });

    return NextResponse.json({ ok: true, subcategoria });
  } catch (error) {
    console.error("Error en PATCH /api/panel/menu/subcategorias/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la subcategoría." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const whereScope =
      auth.session.rol === "SUPERADMIN"
        ? { id }
        : { id, localId: auth.session.localId as string };

    const existente = await db.subcategoria.findFirst({ where: whereScope });
    if (!existente) {
      return NextResponse.json(
        { error: "Subcategoría no encontrada." },
        { status: 404 }
      );
    }

    await db.subcategoria.delete({ where: { id: existente.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/panel/menu/subcategorias/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la subcategoría." },
      { status: 500 }
    );
  }
}