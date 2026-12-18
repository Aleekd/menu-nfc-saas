import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import type { RolUsuario } from "@prisma/client";

export const SESSION_COOKIE_NAME = "menu_nfc_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 días

export interface SessionPayload {
  userId: string;
  username: string;
  rol: RolUsuario;
  localId: string | null;
  tokenVersion: number;
}

export interface SessionUser {
  id: string;
  username: string;
  rol: RolUsuario;
  localId: string | null;
  localNombre: string | null;
  localSlug: string | null;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Falta la variable de entorno JWT_SECRET en .env");
  }
  return new TextEncoder().encode(secret);
}

/** Firma un JWT con los datos mínimos de sesión */
export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getJwtSecret());
}

/** Verifica firma y expiración del JWT */
export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      userId: String(payload.userId),
      username: String(payload.username),
      rol: payload.rol as RolUsuario,
      localId: payload.localId ? String(payload.localId) : null,
      tokenVersion: Number(payload.tokenVersion),
    };
  } catch {
    return null;
  }
}

/** Guarda la cookie HttpOnly en la respuesta actual */
export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

/** Elimina la cookie de sesión */
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Lee la cookie, valida el JWT y comprueba en PostgreSQL que el usuario
 * siga activo y con el mismo tokenVersion (RN-08).
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const usuario = await db.usuario.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      username: true,
      rol: true,
      localId: true,
      tokenVersion: true,
      activo: true,
      local: {
        select: {
          nombre: true,
          slug: true,
        },
      },
    },
  });

  if (!usuario || !usuario.activo) return null;
  if (usuario.tokenVersion !== payload.tokenVersion) return null;

  return {
    id: usuario.id,
    username: usuario.username,
    rol: usuario.rol,
    localId: usuario.localId,
    localNombre: usuario.local?.nombre ?? null,
    localSlug: usuario.local?.slug ?? null,
  };
}