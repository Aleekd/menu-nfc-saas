import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

const USERNAME_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.rol !== "SUPERADMIN") {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();

    const nuevoUsername =
      typeof body?.username === "string"
        ? body.username.trim().toLowerCase()
        : "";
    const nuevoPassword =
      typeof body?.password === "string" ? body.password : "";

    if (!nuevoUsername && !nuevoPassword) {
      return NextResponse.json(
        { error: "Ingresa un nuevo usuario o una nueva contraseña." },
        { status: 400 }
      );
    }

    const usuarioObjetivo = await db.usuario.findUnique({
      where: { id },
      select: { id: true, rol: true },
    });

    if (!usuarioObjetivo) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    if (usuarioObjetivo.rol === "SUPERADMIN") {
      return NextResponse.json(
        { error: "No se puede modificar el Superadministrador desde esta ruta." },
        { status: 400 }
      );
    }

    const dataUpdate: {
      username?: string;
      passwordHash?: string;
      tokenVersion: { increment: number };
    } = {
      tokenVersion: { increment: 1 },
    };

    if (nuevoUsername) {
      if (!USERNAME_REGEX.test(nuevoUsername) || nuevoUsername.length < 3) {
        return NextResponse.json(
          {
            error:
              "El username solo puede contener minúsculas, números y guiones.",
          },
          { status: 400 }
        );
      }
      dataUpdate.username = nuevoUsername;
    }

    if (nuevoPassword) {
      if (nuevoPassword.length < 6) {
        return NextResponse.json(
          { error: "La nueva contraseña debe tener al menos 6 caracteres." },
          { status: 400 }
        );
      }
      dataUpdate.passwordHash = await bcrypt.hash(nuevoPassword, 10);
    }

    const actualizado = await db.usuario.update({
      where: { id },
      data: dataUpdate,
      select: {
        id: true,
        username: true,
        rol: true,
        tokenVersion: true,
      },
    });

    return NextResponse.json({ ok: true, usuario: actualizado });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "Ese nombre de usuario ya está en uso." },
        { status: 409 }
      );
    }
    console.error("Error en PATCH /api/admin/usuarios/[id]/credenciales:", error);
    return NextResponse.json(
      { error: "No se pudieron actualizar las credenciales." },
      { status: 500 }
    );
  }
}