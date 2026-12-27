import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export type PanelMenuSession = NonNullable<
  Awaited<ReturnType<typeof getSession>>
>;

type GuardResult =
  | { ok: true; session: PanelMenuSession }
  | { ok: false; response: NextResponse };

/**
 * Permite acceso únicamente a ADMINISTRADOR y SUPERADMIN.
 * Bloquea a GERENTE con HTTP 403 (RN-06).
 */
export async function requireMenuEditor(): Promise<GuardResult> {
  const session = await getSession();

  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "No autenticado." }, { status: 401 }),
    };
  }

  if (session.rol === "GERENTE") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Tu rol de Gerente solo permite encender o apagar disponibilidad en el Dashboard.",
        },
        { status: 403 }
      ),
    };
  }

  if (session.rol !== "SUPERADMIN" && !session.localId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Tu cuenta no tiene un local asignado." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

/**
 * Resuelve el localId destino con aislamiento multi-tenant (RN-07):
 * - ADMINISTRADOR: siempre forzado a su propio session.localId.
 * - SUPERADMIN: usa el localId indicado en la petición.
 */
export function resolveTargetLocalId(
  session: PanelMenuSession,
  bodyLocalId?: unknown
): string | null {
  if (session.rol === "SUPERADMIN") {
    return typeof bodyLocalId === "string" && bodyLocalId.trim()
      ? bodyLocalId.trim()
      : null;
  }
  return session.localId;
}