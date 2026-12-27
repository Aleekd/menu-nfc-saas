import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireMenuEditor } from "@/lib/panel-auth";

const DIAS_VALIDOS = new Set(["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"]);

function normalizarDias(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const limpios = input
    .map((d) => String(d).trim().toUpperCase())
    .filter((d) => DIAS_VALIDOS.has(d));
  return Array.from(new Set(limpios));
}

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

    const existente = await db.promocion.findFirst({ where: whereScope });
    if (!existente) {
      return NextResponse.json(
        { error: "Promoción no encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const dataUpdate: {
      titulo?: string;
      descripcion?: string | null;
      etiquetaPrecio?: string | null;
      imagenUrl?: string | null;
      diasSemana?: string[];
      activa?: boolean;
      orden?: number;
    } = {};

    if (body?.titulo !== undefined) {
      const titulo = typeof body.titulo === "string" ? body.titulo.trim() : "";
      if (!titulo || titulo.length > 80) {
        return NextResponse.json(
          { error: "El título debe tener entre 1 y 80 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.titulo = titulo;
    }

    if (body?.descripcion !== undefined) {
      const desc =
        typeof body.descripcion === "string" ? body.descripcion.trim() : "";
      if (desc.length > 250) {
        return NextResponse.json(
          { error: "La descripción no puede superar 250 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.descripcion = desc || null;
    }

    if (body?.etiquetaPrecio !== undefined) {
      const etq =
        typeof body.etiquetaPrecio === "string" ? body.etiquetaPrecio.trim() : "";
      if (etq.length > 40) {
        return NextResponse.json(
          { error: "La etiqueta de precio no puede superar 40 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.etiquetaPrecio = etq || null;
    }

    if (body?.imagenUrl !== undefined) {
      const url =
        typeof body.imagenUrl === "string" ? body.imagenUrl.trim() : "";
      dataUpdate.imagenUrl = url || null;
    }

    if (body?.diasSemana !== undefined) {
      dataUpdate.diasSemana = normalizarDias(body.diasSemana);
    }

    if (typeof body?.activa === "boolean") {
      dataUpdate.activa = body.activa;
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

    const promocion = await db.promocion.update({
      where: { id: existente.id },
      data: dataUpdate,
    });

    return NextResponse.json({ ok: true, promocion });
  } catch (error) {
    console.error("Error en PATCH /api/panel/menu/promociones/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la promoción." },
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

    const existente = await db.promocion.findFirst({ where: whereScope });
    if (!existente) {
      return NextResponse.json(
        { error: "Promoción no encontrada." },
        { status: 404 }
      );
    }

    await db.promocion.delete({ where: { id: existente.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/panel/menu/promociones/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la promoción." },
      { status: 500 }
    );
  }
}