import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

type TipoEntidad = "PRODUCTO" | "CATEGORIA" | "SUBCATEGORIA" | "PROMOCION";

const TIPOS_VALIDOS: TipoEntidad[] = [
  "PRODUCTO",
  "CATEGORIA",
  "SUBCATEGORIA",
  "PROMOCION",
];

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  // Cualquier cuenta que no sea SUPERADMIN debe pertenecer a un local
  if (session.rol !== "SUPERADMIN" && !session.localId) {
    return NextResponse.json(
      { error: "Tu cuenta no tiene un local asignado." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const tipo = body?.tipo as TipoEntidad;
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const valor = body?.valor;

    if (!TIPOS_VALIDOS.includes(tipo) || !id || typeof valor !== "boolean") {
      return NextResponse.json(
        { error: "Parámetros inválidos (requiere tipo, id y valor booleano)." },
        { status: 400 }
      );
    }

    // Aislamiento multi-tenant estricto (RN-07):
    // GERENTE y ADMINISTRADOR solo pueden modificar registros de su propio localId
    const whereScope =
      session.rol === "SUPERADMIN"
        ? { id }
        : { id, localId: session.localId as string };

    let resultado: { count: number };

    switch (tipo) {
      case "PRODUCTO":
        resultado = await db.producto.updateMany({
          where: whereScope,
          data: { disponible: valor },
        });
        break;
      case "CATEGORIA":
        resultado = await db.categoria.updateMany({
          where: whereScope,
          data: { activa: valor },
        });
        break;
      case "SUBCATEGORIA":
        resultado = await db.subcategoria.updateMany({
          where: whereScope,
          data: { activa: valor },
        });
        break;
      case "PROMOCION":
        resultado = await db.promocion.updateMany({
          where: whereScope,
          data: { activa: valor },
        });
        break;
    }

    if (resultado.count === 0) {
      return NextResponse.json(
        { error: "Elemento no encontrado o sin permisos sobre este local." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, tipo, id, valor });
  } catch (error) {
    console.error("Error en PATCH /api/panel/disponibilidad:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la disponibilidad." },
      { status: 500 }
    );
  }
}