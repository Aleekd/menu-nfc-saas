import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const CODIGO_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function generarCodigoGenerico(prefijo: string): string {
  const sufijo = crypto.randomBytes(3).toString("hex"); // 6 caracteres hex
  return `${prefijo}-${sufijo}`;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.rol !== "SUPERADMIN") {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const codigoManual =
      typeof body?.codigoSlug === "string"
        ? body.codigoSlug.trim().toLowerCase()
        : "";
    const cantidad = Number(body?.cantidad ?? 1);
    const prefijoRaw =
      typeof body?.prefijo === "string" && body.prefijo.trim()
        ? body.prefijo.trim().toLowerCase()
        : "nfc";

    // Alta individual con código manual
    if (codigoManual) {
      if (!CODIGO_REGEX.test(codigoManual) || codigoManual.length < 3) {
        return NextResponse.json(
          {
            error:
              "El código solo acepta minúsculas, números y guiones (ej. nfc-a1b2c3).",
          },
          { status: 400 }
        );
      }

      const creado = await db.stickerNfc.create({
        data: {
          codigoSlug: codigoManual,
          estado: "DISPONIBLE_STOCK",
        },
      });

      return NextResponse.json(
        { ok: true, creados: 1, stickers: [creado] },
        { status: 201 }
      );
    }

    // Alta por lote con códigos genéricos aleatorios (RN-04)
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 50) {
      return NextResponse.json(
        { error: "Puedes generar entre 1 y 50 stickers por lote." },
        { status: 400 }
      );
    }

    if (!CODIGO_REGEX.test(prefijoRaw)) {
      return NextResponse.json(
        { error: "El prefijo solo acepta letras minúsculas y números." },
        { status: 400 }
      );
    }

    const registros = Array.from({ length: cantidad }, () => ({
      codigoSlug: generarCodigoGenerico(prefijoRaw),
      estado: "DISPONIBLE_STOCK" as const,
    }));

    const resultado = await db.stickerNfc.createMany({
      data: registros,
      skipDuplicates: true,
    });

    return NextResponse.json(
      { ok: true, creados: resultado.count },
      { status: 201 }
    );
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "Ese código de sticker ya existe en inventario." },
        { status: 409 }
      );
    }
    console.error("Error en POST /api/admin/stickers:", error);
    return NextResponse.json(
      { error: "No se pudieron registrar los stickers." },
      { status: 500 }
    );
  }
}