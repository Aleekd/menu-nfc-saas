import Link from "next/link";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluarSuscripcion } from "@/lib/subscription";
import {
  DashboardOperativo,
  type CategoriaDashItem,
  type LocalSelectorItem,
  type ProductoDashItem,
  type PromocionDashItem,
} from "@/components/panel/DashboardOperativo";
import {
  SelectorLocalSuperadmin,
  type LocalCardSuperadmin,
} from "@/components/panel/SelectorLocalSuperadmin";

export const instant = false;

interface DashboardPageProps {
  searchParams: Promise<{ local?: string }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const esSuperadmin = session.rol === "SUPERADMIN";

  let localesDisponibles: LocalSelectorItem[] = [];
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
            Crea tu primer bar o restaurante en la consola de Superadministrador
            para operar su Dashboard.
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
          destino="/panel"
          titulo="Elige un negocio para abrir su Dashboard"
          descripcion="Selecciona el bar, restaurante o cafetería cuya disponibilidad en turno deseas operar."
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
    redirect("/login");
  }

  const [local, categoriasRaw, productosRaw, promocionesRaw] =
    await Promise.all([
      db.local.findUnique({
        where: { id: localIdObjetivo },
        select: {
          id: true,
          nombre: true,
          slug: true,
          estadoSuscripcion: true,
          fechaVencimiento: true,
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
    redirect("/login");
  }

  const resumen = evaluarSuscripcion(
    local.fechaVencimiento,
    local.estadoSuscripcion
  );

  const categorias: CategoriaDashItem[] = categoriasRaw.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    activa: c.activa,
    totalProductos: c._count.productos,
    subcategorias: c.subcategorias.map((s) => ({
      id: s.id,
      categoriaId: s.categoriaId,
      nombre: s.nombre,
      activa: s.activa,
      totalProductos: s._count.productos,
    })),
  }));

  const productos: ProductoDashItem[] = productosRaw.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    precio: Number(p.precio),
    disponible: p.disponible,
    categoriaId: p.categoriaId,
    categoriaNombre: p.categoria.nombre,
    subcategoriaId: p.subcategoriaId,
    subcategoriaNombre: p.subcategoria?.nombre ?? null,
  }));

  const promociones: PromocionDashItem[] = promocionesRaw.map((pr) => ({
    id: pr.id,
    titulo: pr.titulo,
    descripcion: pr.descripcion,
    etiquetaPrecio: pr.etiquetaPrecio,
    diasSemana: pr.diasSemana,
    activa: pr.activa,
  }));

  return (
    <DashboardOperativo
      key={local.id}
      local={{
        id: local.id,
        nombre: local.nombre,
        slug: local.slug,
        estadoEfectivo: resumen.estadoEfectivo,
        etiquetaTiempo: resumen.etiquetaTiempo,
      }}
      categoriasIniciales={categorias}
      productosIniciales={productos}
      promocionesIniciales={promociones}
      esSuperadmin={esSuperadmin}
      localesDisponibles={localesDisponibles}
    />
  );
}