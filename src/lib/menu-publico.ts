import type {
  EstadoSuscripcion,
  TemaMenu,
  TipoImagenCategoria,
} from "@prisma/client";
import { db } from "@/lib/db";
import { evaluarSuscripcion } from "@/lib/subscription";
import type {
  MenuPublicoCategoria,
  MenuPublicoLocal,
  MenuPublicoProducto,
  MenuPublicoPromocion,
  MenuPublicoSubcategoria,
} from "@/components/menu-publico/types";

export type MotivoBloqueoMenu =
  | "NO_ENCONTRADO"
  | "EN_STOCK"
  | "DESACTIVADO"
  | "QR_INACTIVO"
  | "SUSPENDIDO";

export type ResultadoMenuPublico =
  | {
      ok: false;
      motivo: MotivoBloqueoMenu;
      localNombre?: string;
    }
  | {
      ok: true;
      local: MenuPublicoLocal;
      promociones: MenuPublicoPromocion[];
      categorias: MenuPublicoCategoria[];
    };

interface LocalBaseMenu {
  id: string;
  slug: string;
  nombre: string;
  temaMenu: TemaMenu;
  plantillaMenu: string;
  instagramUrl: string | null;
  facebookUrl: string | null;
  googleMapsUrl: string | null;
  estadoSuscripcion: EstadoSuscripcion;
  fechaVencimiento: Date;
  activo: boolean;
}

const LOCAL_MENU_SELECT = {
  id: true,
  slug: true,
  nombre: true,
  temaMenu: true,
  plantillaMenu: true,
  instagramUrl: true,
  facebookUrl: true,
  googleMapsUrl: true,
  estadoSuscripcion: true,
  fechaVencimiento: true,
  activo: true,
} as const;

const MAPA_IMAGEN_DEFAULT: Record<TipoImagenCategoria, string> = {
  COMIDA: "/defaults/comida.svg",
  ENTRADAS: "/defaults/entradas.svg",
  BEBIDAS: "/defaults/bebidas.svg",
  POSTRES: "/defaults/postres.svg",
};

const MAPA_DIA_INGLES_A_ES: Record<string, string> = {
  Mon: "LUN",
  Tue: "MAR",
  Wed: "MIE",
  Thu: "JUE",
  Fri: "VIE",
  Sat: "SAB",
  Sun: "DOM",
};

export function obtenerDiaSemanaHoyMX(): string {
  const cortoEn = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City",
    weekday: "short",
  }).format(new Date());
  return MAPA_DIA_INGLES_A_ES[cortoEn] ?? "LUN";
}

function resolverImagenProducto(
  imagenUrl: string | null,
  tipoSubcategoria: TipoImagenCategoria | null,
  tipoCategoria: TipoImagenCategoria
): string {
  if (imagenUrl && imagenUrl.trim().length > 0) {
    return imagenUrl.trim();
  }
  const tipoFinal = tipoSubcategoria ?? tipoCategoria;
  return MAPA_IMAGEN_DEFAULT[tipoFinal] ?? "/defaults/comida.svg";
}

async function construirMenuDeLocal(
  local: LocalBaseMenu
): Promise<ResultadoMenuPublico> {
  if (!local.activo) {
    return { ok: false, motivo: "SUSPENDIDO", localNombre: local.nombre };
  }

  const evaluacion = evaluarSuscripcion(
    local.fechaVencimiento,
    local.estadoSuscripcion
  );

  if (evaluacion.estadoEfectivo === "SUSPENDIDA") {
    return { ok: false, motivo: "SUSPENDIDO", localNombre: local.nombre };
  }

  const [categoriasRaw, promocionesRaw] = await Promise.all([
    db.categoria.findMany({
      where: { localId: local.id, activa: true },
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      include: {
        productos: {
          where: { subcategoriaId: null },
          orderBy: [{ orden: "asc" }, { nombre: "asc" }],
        },
        subcategorias: {
          where: { activa: true },
          orderBy: [{ orden: "asc" }, { nombre: "asc" }],
          include: {
            productos: {
              orderBy: [{ orden: "asc" }, { nombre: "asc" }],
            },
          },
        },
      },
    }),
    db.promocion.findMany({
      where: { localId: local.id, activa: true },
      orderBy: [{ orden: "asc" }, { titulo: "asc" }],
    }),
  ]);

  const diaHoy = obtenerDiaSemanaHoyMX();

  const promociones: MenuPublicoPromocion[] = promocionesRaw
    .filter(
      (pr) => pr.diasSemana.length === 0 || pr.diasSemana.includes(diaHoy)
    )
    .map((pr) => ({
      id: pr.id,
      titulo: pr.titulo,
      descripcion: pr.descripcion,
      etiquetaPrecio: pr.etiquetaPrecio,
      imagenUrl: pr.imagenUrl,
      diasSemana: pr.diasSemana,
    }));

  const categorias: MenuPublicoCategoria[] = categoriasRaw
    .map((cat) => {
      const productosDirectos: MenuPublicoProducto[] = cat.productos.map(
        (p) => ({
          id: p.id,
          categoriaId: p.categoriaId,
          subcategoriaId: null,
          nombre: p.nombre,
          descripcion: p.descripcion,
          precio: Number(p.precio),
          imagenUrl: p.imagenUrl,
          imagenResuelta: resolverImagenProducto(
            p.imagenUrl,
            null,
            cat.tipoImagenDefault
          ),
          disponible: p.disponible,
        })
      );

      const subcategorias: MenuPublicoSubcategoria[] = cat.subcategorias
        .map((sub) => ({
          id: sub.id,
          categoriaId: sub.categoriaId,
          nombre: sub.nombre,
          tipoImagenDefault: sub.tipoImagenDefault,
          productos: sub.productos.map((p) => ({
            id: p.id,
            categoriaId: p.categoriaId,
            subcategoriaId: sub.id,
            nombre: p.nombre,
            descripcion: p.descripcion,
            precio: Number(p.precio),
            imagenUrl: p.imagenUrl,
            imagenResuelta: resolverImagenProducto(
              p.imagenUrl,
              sub.tipoImagenDefault,
              cat.tipoImagenDefault
            ),
            disponible: p.disponible,
          })),
        }))
        .filter((sub) => sub.productos.length > 0);

      return {
        id: cat.id,
        nombre: cat.nombre,
        tipoImagenDefault: cat.tipoImagenDefault,
        subcategorias,
        productosDirectos,
      };
    })
    .filter(
      (cat) => cat.productosDirectos.length > 0 || cat.subcategorias.length > 0
    );

  return {
    ok: true,
    local: {
      id: local.id,
      slug: local.slug,
      nombre: local.nombre,
      temaMenu: local.temaMenu,
      plantillaMenu: local.plantillaMenu,
      instagramUrl: local.instagramUrl,
      facebookUrl: local.facebookUrl,
      googleMapsUrl: local.googleMapsUrl,
    },
    promociones,
    categorias,
  };
}

export async function cargarMenuPorSticker(
  codigoSlugRaw: string
): Promise<ResultadoMenuPublico> {
  const codigoSlug = decodeURIComponent(codigoSlugRaw).trim().toLowerCase();
  if (!codigoSlug) {
    return { ok: false, motivo: "NO_ENCONTRADO" };
  }

  const sticker = await db.stickerNfc.findFirst({
    where: {
      codigoSlug: {
        equals: codigoSlug,
        mode: "insensitive",
      },
    },
    include: {
      local: { select: LOCAL_MENU_SELECT },
    },
  });

  if (!sticker) {
    return { ok: false, motivo: "NO_ENCONTRADO" };
  }

  if (sticker.estado === "DESACTIVADO") {
    return { ok: false, motivo: "DESACTIVADO" };
  }

  if (sticker.estado === "DISPONIBLE_STOCK" || !sticker.local) {
    return { ok: false, motivo: "EN_STOCK" };
  }

  return construirMenuDeLocal(sticker.local);
}

export async function cargarMenuPorQr(
  codigoQrRaw: string
): Promise<ResultadoMenuPublico> {
  const codigoQr = decodeURIComponent(codigoQrRaw).trim().toLowerCase();
  if (!codigoQr) {
    return { ok: false, motivo: "NO_ENCONTRADO" };
  }

  const local = await db.local.findFirst({
    where: {
      codigoQr: {
        equals: codigoQr,
        mode: "insensitive",
      },
    },
    select: {
      ...LOCAL_MENU_SELECT,
      accesoQrActivo: true,
    },
  });

  if (!local) {
    return { ok: false, motivo: "QR_INACTIVO" };
  }

  if (!local.accesoQrActivo) {
    return { ok: false, motivo: "QR_INACTIVO", localNombre: local.nombre };
  }

  return construirMenuDeLocal(local);
}