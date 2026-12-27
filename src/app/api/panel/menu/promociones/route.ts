import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireMenuEditor, resolveTargetLocalId } from "@/lib/panel-auth";

const DIAS_VALIDOS = new Set(["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"]);

function normalizarDias(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const limpios = input
    .map((d) => String(d).trim().toUpperCase())
    .filter((d) => DIAS_VALIDOS.has(d));
  return Array.from(new Set(limpios));
}

export async function POST(request: Request) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const localId = resolveTargetLocalId(auth.session, body?.localId);
    const titulo = typeof body?.titulo === "string" ? body.titulo.trim() : "";
    const descripcionRaw =
      typeof body?.descripcion === "string" ? body.descripcion.trim() : "";
    const etiquetaPrecioRaw =
      typeof body?.etiquetaPrecio === "string" ? body.etiquetaPrecio.trim() : "";
    const imagenUrlRaw =
      typeof body?.imagenUrl === "string" ? body.imagenUrl.trim() : "";
    const diasSemana = normalizarDias(body?.diasSemana);
    const activa = typeof body?.activa === "boolean" ? body.activa : true;
    const orden =
      body?.orden !== undefined && Number.isInteger(Number(body.orden))
        ? Number(body.orden)
        : 0;

    if (!localId) {
      return NextResponse.json(
        { error: "Debes indicar el local destino." },
        { status: 400 }
      );
    }

    if (!titulo || titulo.length > 80) {
      return NextResponse.json(
        { error: "El título de la promoción es obligatorio (máx. 80 caracteres)." },
        { status: 400 }
      );
    }

    if (descripcionRaw.length > 250) {
      return NextResponse.json(
        { error: "La descripción no puede superar 250 caracteres." },
        { status: 400 }
      );
    }

    if (etiquetaPrecioRaw.length > 40) {
      return NextResponse.json(
        { error: "La etiqueta de precio no puede superar 40 caracteres." },
        { status: 400 }
      );
    }

    const promocion = await db.promocion.create({
      data: {
        localId,
        titulo,
        descripcion: descripcionRaw || null,
        etiquetaPrecio: etiquetaPrecioRaw || null,
        imagenUrl: imagenUrlRaw || null,
        diasSemana,
        activa,
        orden,
      },
    });

    return NextResponse.json({ ok: true, promocion }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/panel/menu/promociones:", error);
    return NextResponse.json(
      { error: "No se pudo crear la promoción." },
      { status: 500 }
    );
  }
}