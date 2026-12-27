import { NextResponse } from "next/server";
import type { TemaMenu } from "@prisma/client";
import { db } from "@/lib/db";
import { requireMenuEditor, resolveTargetLocalId } from "@/lib/panel-auth";

const TEMAS_VALIDOS: TemaMenu[] = ["BLANCO", "OSCURO"];

export async function PATCH(request: Request) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const temaMenu = body?.temaMenu as TemaMenu;
    const localId = resolveTargetLocalId(auth.session, body?.localId);

    if (!localId) {
      return NextResponse.json(
        { error: "Debes indicar el local a actualizar." },
        { status: 400 }
      );
    }

    if (!TEMAS_VALIDOS.includes(temaMenu)) {
      return NextResponse.json(
        { error: "Tema inválido. Usa BLANCO u OSCURO." },
        { status: 400 }
      );
    }

    const existe = await db.local.findUnique({
      where: { id: localId },
      select: { id: true },
    });

    if (!existe) {
      return NextResponse.json(
        { error: "Local no encontrado." },
        { status: 404 }
      );
    }

    const actualizado = await db.local.update({
      where: { id: localId },
      data: { temaMenu },
      select: { id: true, slug: true, temaMenu: true },
    });

    return NextResponse.json({ ok: true, local: actualizado });
  } catch (error) {
    console.error("Error en PATCH /api/panel/menu/tema:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el tema del menú." },
      { status: 500 }
    );
  }
}