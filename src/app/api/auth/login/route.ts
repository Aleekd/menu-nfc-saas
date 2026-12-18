import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawUsername = typeof body?.username === "string" ? body.username : "";
    const password = typeof body?.password === "string" ? body.password : "";

    // Normalizamos a minúsculas y sin espacios accidentales (RN-07)
    const username = rawUsername.trim().toLowerCase();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Ingresa tu usuario y contraseña." },
        { status: 400 }
      );
    }

    const usuario = await db.usuario.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        passwordHash: true,
        rol: true,
        localId: true,
        tokenVersion: true,
        activo: true,
      },
    });

    // Mensaje genérico en 401 para no revelar qué usuarios existen
    if (!usuario || !usuario.activo) {
      return NextResponse.json(
        { error: "Usuario o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const passwordValido = await bcrypt.compare(password, usuario.passwordHash);
    if (!passwordValido) {
      return NextResponse.json(
        { error: "Usuario o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: usuario.id,
      username: usuario.username,
      rol: usuario.rol,
      localId: usuario.localId,
      tokenVersion: usuario.tokenVersion,
    });

    await setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      usuario: {
        id: usuario.id,
        username: usuario.username,
        rol: usuario.rol,
        localId: usuario.localId,
      },
    });
  } catch (error) {
    console.error("Error en POST /api/auth/login:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al iniciar sesión." },
      { status: 500 }
    );
  }
}