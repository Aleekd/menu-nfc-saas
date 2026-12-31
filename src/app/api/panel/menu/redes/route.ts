import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

function normalizarUrlOpcional(valor: unknown): {
  ok: boolean;
  url: string | null;
} {
  if (valor === null || valor === undefined) return { ok: true, url: null };
  if (typeof valor !== "string") return { ok: false, url: null };

  const limpio = valor.trim();
  if (!limpio) return { ok: true, url: null };

  if (limpio.length > 300) return { ok: false, url: null };

  const conProtocolo = /^https?:\/\//i.test(limpio)
    ? limpio
    : `https://${limpio}`;

  try {
    const parsed = new URL(conProtocolo);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, url: null };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, url: null };
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  if (session.rol === "GERENTE") {
    return NextResponse.json(
      { error: "No tienes permisos para modificar las redes sociales." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const localIdDestino =
      session.rol === "SUPERADMIN" && typeof body?.localId === "string"
        ? body.localId.trim()
        : session.localId;

    if (!localIdDestino) {
      return NextResponse.json(
        { error: "Local destino no especificado." },
        { status: 400 }
      );
    }

    const ig = normalizarUrlOpcional(body?.instagramUrl);
    const fb = normalizarUrlOpcional(body?.facebookUrl);
    const gm = normalizarUrlOpcional(body?.googleMapsUrl);

    if (!ig.ok || !fb.ok || !gm.ok) {
      return NextResponse.json(
        {
          error:
            "Algún enlace no tiene formato de URL válido (usa enlaces tipo https://...).",
        },
        { status: 400 }
      );
    }

    const existe = await db.local.findUnique({
      where: { id: localIdDestino },
      select: { id: true },
    });

    if (!existe) {
      return NextResponse.json(
        { error: "Local no encontrado." },
        { status: 404 }
      );
    }

    const actualizado = await db.local.update({
      where: { id: localIdDestino },
      data: {
        instagramUrl: ig.url,
        facebookUrl: fb.url,
        googleMapsUrl: gm.url,
      },
      select: {
        id: true,
        instagramUrl: true,
        facebookUrl: true,
        googleMapsUrl: true,
      },
    });

    return NextResponse.json({ ok: true, local: actualizado });
  } catch (error) {
    console.error("Error en PATCH /api/panel/menu/redes:", error);
    return NextResponse.json(
      { error: "No se pudieron guardar las redes sociales." },
      { status: 500 }
    );
  }
}