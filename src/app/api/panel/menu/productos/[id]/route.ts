import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireMenuEditor } from "@/lib/panel-auth";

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

    const existente = await db.producto.findFirst({ where: whereScope });
    if (!existente) {
      return NextResponse.json(
        { error: "Producto no encontrado." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const dataUpdate: {
      categoriaId?: string;
      subcategoriaId?: string | null;
      nombre?: string;
      descripcion?: string | null;
      precio?: string;
      imagenUrl?: string | null;
      disponible?: boolean;
      orden?: number;
    } = {};

    let categoriaFinalId = existente.categoriaId;

    if (body?.categoriaId !== undefined) {
      const catId = String(body.categoriaId).trim();
      const cat = await db.categoria.findFirst({
        where: { id: catId, localId: existente.localId },
        select: { id: true },
      });
      if (!cat) {
        return NextResponse.json(
          { error: "La categoría destino no pertenece a este local." },
          { status: 400 }
        );
      }
      dataUpdate.categoriaId = cat.id;
      categoriaFinalId = cat.id;

      // Si cambió de categoría y no mandaron nueva subcategoría, limpiamos la anterior
      if (cat.id !== existente.categoriaId && body?.subcategoriaId === undefined) {
        dataUpdate.subcategoriaId = null;
      }
    }

    if (body?.subcategoriaId !== undefined) {
      const subId =
        typeof body.subcategoriaId === "string" ? body.subcategoriaId.trim() : "";
      if (!subId) {
        dataUpdate.subcategoriaId = null;
      } else {
        const sub = await db.subcategoria.findFirst({
          where: {
            id: subId,
            categoriaId: categoriaFinalId,
            localId: existente.localId,
          },
          select: { id: true },
        });
        if (!sub) {
          return NextResponse.json(
            { error: "La subcategoría no corresponde a la categoría elegida." },
            { status: 400 }
          );
        }
        dataUpdate.subcategoriaId = sub.id;
      }
    }

    if (body?.nombre !== undefined) {
      const nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
      if (!nombre || nombre.length > 80) {
        return NextResponse.json(
          { error: "El nombre debe tener entre 1 y 80 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.nombre = nombre;
    }

    if (body?.descripcion !== undefined) {
      const desc =
        typeof body.descripcion === "string" ? body.descripcion.trim() : "";
      if (desc.length > 300) {
        return NextResponse.json(
          { error: "La descripción no puede superar 300 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.descripcion = desc || null;
    }

    if (body?.precio !== undefined) {
      const precioNum = Number(body.precio);
      if (!Number.isFinite(precioNum) || precioNum < 0 || precioNum > 999999.99) {
        return NextResponse.json(
          { error: "Ingresa un precio válido." },
          { status: 400 }
        );
      }
      dataUpdate.precio = precioNum.toFixed(2);
    }

    if (body?.imagenUrl !== undefined) {
      const url =
        typeof body.imagenUrl === "string" ? body.imagenUrl.trim() : "";
      dataUpdate.imagenUrl = url || null;
    }

    if (typeof body?.disponible === "boolean") {
      dataUpdate.disponible = body.disponible;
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

    const producto = await db.producto.update({
      where: { id: existente.id },
      data: dataUpdate,
    });

    return NextResponse.json({
      ok: true,
      producto: { ...producto, precio: Number(producto.precio) },
    });
  } catch (error) {
    console.error("Error en PATCH /api/panel/menu/productos/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el producto." },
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

    const existente = await db.producto.findFirst({ where: whereScope });
    if (!existente) {
      return NextResponse.json(
        { error: "Producto no encontrado." },
        { status: 404 }
      );
    }

    await db.producto.delete({ where: { id: existente.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/panel/menu/productos/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el producto." },
      { status: 500 }
    );
  }
}