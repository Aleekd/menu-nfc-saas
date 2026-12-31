import Link from "next/link";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluarSuscripcion } from "@/lib/subscription";
import {
  MenuManager,
  type CategoriaMenuItem,
  type LocalMenuSelectorItem,
  type ProductoMenuItem,
  type PromocionMenuItem,
} from "@/components/panel/MenuManager";
import {
  SelectorLocalSuperadmin,
  type LocalCardSuperadmin,
} from "@/components/panel/SelectorLocalSuperadmin";
import { RedesYQrLocalCard } from "@/components/panel/RedesYQrLocalCard";
export const instant = false;

interface MenuPageProps {
  searchParams: Promise<{ local?: string }>;
}

export default async function MenuPage({ searchParams }: MenuPageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  // Protección estricta en servidor: GERENTE no puede editar el menú (RN-06)
  if (session.rol === "GERENTE") {
    redirect("/panel");
  }

  const params = await searchParams;
  const esSuperadmin = session.rol === "SUPERADMIN";

  let localesDisponibles: LocalMenuSelectorItem[] = [];
  let localIdObjetivo: string | null = session.localId;

  if (esSuperadmin) {
    const todosLocales = await db.local.findMany({
      orderBy: { creadoEn: "asc" },
      select: {
        id: true,
        nombre: true,
        slug: true,
        plantillaMenu: true,
        estadoSuscripcion: true,
        fechaVencimiento: true,
      },
    });

    if (todosLocales.length === 0) {
      return (
        <section className="flex min-h-64 flex-col items-start justify-center gap-3 rounded-2xl border border-[#27272A] bg-[#111113] p-6 sm:p-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#18181B] text-[#A1A1AA]">
            <Store className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
            Aún no hay locales registrados
          </h2>
          <p className="max-w-prose text-sm text-[#A1A1AA]">
            Crea primero un bar o restaurante en la consola de
            Superadministrador para gestionar su carta.
          </p>
          <Link
            href="/panel/admin"
            className="mt-1 inline-flex items-center rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
          >
            Ir a Superadministrador
          </Link>
        </section>
      );
    }

    const elegido = params.local
      ? todosLocales.find((l) => l.slug === params.local)
      : null;

    // Si SUPERADMIN entra sin ?local= válido, muestra selector explícito
    if (!elegido) {
      const cards: LocalCardSuperadmin[] = todosLocales.map((l) => {
        const res = evaluarSuscripcion(l.fechaVencimiento, l.estadoSuscripcion);
        return {
          id: l.id,
          nombre: l.nombre,
          slug: l.slug,
          plantillaMenu: l.plantillaMenu,
          estadoEfectivo: res.estadoEfectivo,
          etiquetaTiempo: res.etiquetaTiempo,
        };
      });

      return (
        <SelectorLocalSuperadmin
          destino="/panel/menu"
          titulo="Elige un negocio para editar su Menú y Productos"
          descripcion="Selecciona el establecimiento cuyas categorías, productos, promociones o tema deseas administrar."
          locales={cards}
        />
      );
    }

    localesDisponibles = todosLocales.map(({ id, nombre, slug }) => ({
      id,
      nombre,
      slug,
    }));
    localIdObjetivo = elegido.id;
  }

  if (!localIdObjetivo) {
    redirect("/panel");
  }

  const [local, categoriasRaw, productosRaw, promocionesRaw] =
    await Promise.all([
      db.local.findUnique({
        where: { id: localIdObjetivo },
        select: {
          id: true,
          nombre: true,
          slug: true,
          temaMenu: true,
          instagramUrl: true,
          facebookUrl: true,
          googleMapsUrl: true,
          accesoQrActivo: true,
          codigoQr: true,
        },
      }),
      db.categoria.findMany({
        where: { localId: localIdObjetivo },
        orderBy: [{ orden: "asc" }, { nombre: "asc" }],
        include: {
          _count: { select: { productos: true } },
          subcategorias: {
            orderBy: [{ orden: "asc" }, { nombre: "asc" }],
            include: {
              _count: { select: { productos: true } },
            },
          },
        },
      }),
      db.producto.findMany({
        where: { localId: localIdObjetivo },
        orderBy: [
          { categoria: { orden: "asc" } },
          { orden: "asc" },
          { nombre: "asc" },
        ],
        include: {
          categoria: { select: { nombre: true } },
          subcategoria: { select: { nombre: true } },
        },
      }),
      db.promocion.findMany({
        where: { localId: localIdObjetivo },
        orderBy: [{ orden: "asc" }, { titulo: "asc" }],
      }),
    ]);

  if (!local) {
    redirect("/panel");
  }

  const categorias: CategoriaMenuItem[] = categoriasRaw.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    tipoImagenDefault: c.tipoImagenDefault,
    orden: c.orden,
    activa: c.activa,
    totalProductos: c._count.productos,
    subcategorias: c.subcategorias.map((s) => ({
      id: s.id,
      categoriaId: s.categoriaId,
      nombre: s.nombre,
      tipoImagenDefault: s.tipoImagenDefault,
      orden: s.orden,
      activa: s.activa,
      totalProductos: s._count.productos,
    })),
  }));

  const productos: ProductoMenuItem[] = productosRaw.map((p) => ({
    id: p.id,
    categoriaId: p.categoriaId,
    categoriaNombre: p.categoria.nombre,
    subcategoriaId: p.subcategoriaId,
    subcategoriaNombre: p.subcategoria?.nombre ?? null,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: Number(p.precio),
    imagenUrl: p.imagenUrl,
    disponible: p.disponible,
    orden: p.orden,
  }));

  const promociones: PromocionMenuItem[] = promocionesRaw.map((pr) => ({
    id: pr.id,
    titulo: pr.titulo,
    descripcion: pr.descripcion,
    etiquetaPrecio: pr.etiquetaPrecio,
    imagenUrl: pr.imagenUrl,
    diasSemana: pr.diasSemana,
    activa: pr.activa,
    orden: pr.orden,
  }));

  return (
  <div className="flex flex-col gap-6">
    <MenuManager
      key={local.id}
      local={{
        id: local.id,
        nombre: local.nombre,
        slug: local.slug,
        temaMenu: local.temaMenu,
      }}
      categorias={categorias}
      productos={productos}
      promociones={promociones}
      esSuperadmin={esSuperadmin}
      localesDisponibles={localesDisponibles}
    />

    <RedesYQrLocalCard
      key={`redes-qr-${local.id}`}
      localId={local.id}
      localNombre={local.nombre}
      localSlug={local.slug}
      instagramUrlInicial={local.instagramUrl}
      facebookUrlInicial={local.facebookUrl}
      googleMapsUrlInicial={local.googleMapsUrl}
      accesoQrActivo={local.accesoQrActivo}
      codigoQr={local.codigoQr}
    />
  </div>
);
}
