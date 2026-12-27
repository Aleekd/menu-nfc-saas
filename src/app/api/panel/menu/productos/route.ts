import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireMenuEditor } from "@/lib/panel-auth";

export async function POST(request: Request) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const categoriaId =
      typeof body?.categoriaId === "string" ? body.categoriaId.trim() : "";
    const subcategoriaIdRaw =
      typeof body?.subcategoriaId === "string" ? body.subcategoriaId.trim() : "";
    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const descripcionRaw =
      typeof body?.descripcion === "string" ? body.descripcion.trim() : "";
    const imagenUrlRaw =
      typeof body?.imagenUrl === "string" ? body.imagenUrl.trim() : "";
    const precioNum = Number(body?.precio);
    const orden =
      body?.orden !== undefined && Number.isInteger(Number(body.orden))
        ? Number(body.orden)
        : 0;
    const disponible =
      typeof body?.disponible === "boolean" ? body.disponible : true;

    if (!categoriaId || !nombre || nombre.length > 80) {
      return NextResponse.json(
        { error: "Categoría y nombre del producto (máx. 80 caracteres) son obligatorios." },
        { status: 400 }
      );
    }

    if (descripcionRaw.length > 300) {
      return NextResponse.json(
        { error: "La descripción no puede superar 300 caracteres." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(precioNum) || precioNum < 0 || precioNum > 999999.99) {
      return NextResponse.json(
        { error: "Ingresa un precio válido (mayor o igual a 0)." },
        { status: 400 }
      );
    }

    // Validamos que la categoría pertenezca al local permitido (RN-07)
    const whereCat =
      auth.session.rol === "SUPERADMIN"
        ? { id: categoriaId }
        : { id: categoriaId, localId: auth.session.localId as string };

    const categoria = await db.categoria.findFirst({
      where: whereCat,
      select: { id: true, localId: true },
    });

    if (!categoria) {
      return NextResponse.json(
        { error: "Categoría no encontrada en este local." },
        { status: 404 }
      );
    }

    // Si trae subcategoría, validamos que pertenezca a la misma categoría y local
    let subcategoriaId: string | null = null;
    if (subcategoriaIdRaw) {
      const sub = await db.subcategoria.findFirst({
        where: {
          id: subcategoriaIdRaw,
          categoriaId: categoria.id,
          localId: categoria.localId,
        },
        select: { id: true },
      });

      if (!sub) {
        return NextResponse.json(
          { error: "La subcategoría no pertenece a la categoría seleccionada." },
          { status: 400 }
        );
      }
      subcategoriaId = sub.id;
    }

    const producto = await db.producto.create({
      data: {
        localId: categoria.localId,
        categoriaId: categoria.id,
        subcategoriaId,
        nombre,
        descripcion: descripcionRaw || null,
        precio: precioNum.toFixed(2),
        imagenUrl: imagenUrlRaw || null,
        disponible,
        orden,
      },
    });

    return NextResponse.json(
      { ok: true, producto: { ...producto, precio: Number(producto.precio) } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en POST /api/panel/menu/productos:", error);
    return NextResponse.json(
      { error: "No se pudo crear el producto." },
      { status: 500 }
    );
  }
}