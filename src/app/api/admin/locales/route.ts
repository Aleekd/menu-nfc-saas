import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sumarMeses } from "@/lib/subscription";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.rol !== "SUPERADMIN") {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const slug =
      typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const mesesIniciales = Number(body?.mesesIniciales ?? 1);
    const stickersContratados = Number(body?.stickersContratados ?? 10);
    const passwordAdmin =
      typeof body?.passwordAdmin === "string" ? body.passwordAdmin : "";
    const passwordGerente =
      typeof body?.passwordGerente === "string" ? body.passwordGerente : "";

    if (!nombre || !slug) {
      return NextResponse.json(
        { error: "El nombre del local y su slug son obligatorios." },
        { status: 400 }
      );
    }

    if (!SLUG_REGEX.test(slug) || slug.length < 2 || slug.length > 32) {
      return NextResponse.json(
        {
          error:
            "El slug solo puede tener letras minúsculas, números y guiones (ej. la-cantina o mich).",
        },
        { status: 400 }
      );
    }

    if (passwordAdmin.length < 6 || passwordGerente.length < 6) {
      return NextResponse.json(
        { error: "Las contraseñas iniciales deben tener al menos 6 caracteres." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(mesesIniciales) || mesesIniciales < 1 || mesesIniciales > 36) {
      return NextResponse.json(
        { error: "Los meses iniciales deben estar entre 1 y 36." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(stickersContratados) ||
      stickersContratados < 0 ||
      stickersContratados > 500
    ) {
      return NextResponse.json(
        { error: "La cantidad de stickers contratados no es válida." },
        { status: 400 }
      );
    }

    const [hashAdmin, hashGerente] = await Promise.all([
      bcrypt.hash(passwordAdmin, 10),
      bcrypt.hash(passwordGerente, 10),
    ]);

    const fechaVencimiento = sumarMeses(new Date(), mesesIniciales);

    const resultado = await db.$transaction(async (tx) => {
      const local = await tx.local.create({
        data: {
          nombre,
          slug,
          fechaVencimiento,
          estadoSuscripcion: "ACTIVA",
          stickersContratados,
          repuestosGratuitosTotales: 3,
          repuestosGratuitosUsados: 0,
        },
      });

      const usuarioAdmin = await tx.usuario.create({
        data: {
          localId: local.id,
          username: `${slug}-adm`,
          passwordHash: hashAdmin,
          rol: "ADMINISTRADOR",
        },
        select: { id: true, username: true, rol: true },
      });

      const usuarioGerente = await tx.usuario.create({
        data: {
          localId: local.id,
          username: `${slug}-ger`,
          passwordHash: hashGerente,
          rol: "GERENTE",
        },
        select: { id: true, username: true, rol: true },
      });

      return { local, usuarios: [usuarioAdmin, usuarioGerente] };
    });

    return NextResponse.json({ ok: true, ...resultado }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "Ya existe un local o usuario con ese slug." },
        { status: 409 }
      );
    }
    console.error("Error en POST /api/admin/locales:", error);
    return NextResponse.json(
      { error: "No se pudo registrar el local." },
      { status: 500 }
    );
  }
}