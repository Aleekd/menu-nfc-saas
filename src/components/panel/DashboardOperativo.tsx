"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  FolderTree,
  Search,
  Store,
  Tag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { EstadoSuscripcion } from "@prisma/client";

export interface LocalSelectorItem {
  id: string;
  nombre: string;
  slug: string;
}

export interface SubcategoriaDashItem {
  id: string;
  categoriaId: string;
  nombre: string;
  activa: boolean;
  totalProductos: number;
}

export interface CategoriaDashItem {
  id: string;
  nombre: string;
  activa: boolean;
  totalProductos: number;
  subcategorias: SubcategoriaDashItem[];
}

export interface ProductoDashItem {
  id: string;
  nombre: string;
  precio: number;
  disponible: boolean;
  categoriaId: string;
  categoriaNombre: string;
  subcategoriaId: string | null;
  subcategoriaNombre: string | null;
}

export interface PromocionDashItem {
  id: string;
  titulo: string;
  descripcion: string | null;
  etiquetaPrecio: string | null;
  diasSemana: string[];
  activa: boolean;
}

export interface LocalDashData {
  id: string;
  nombre: string;
  slug: string;
  estadoEfectivo: EstadoSuscripcion;
  etiquetaTiempo: string;
}

interface DashboardOperativoProps {
  local: LocalDashData;
  categoriasIniciales: CategoriaDashItem[];
  productosIniciales: ProductoDashItem[];
  promocionesIniciales: PromocionDashItem[];
  esSuperadmin: boolean;
  localesDisponibles: LocalSelectorItem[];
}

const BADGE_SUSCRIPCION: Record<
  EstadoSuscripcion,
  { label: string; bg: string; dot: string }
> = {
  ACTIVA: {
    label: "ACTIVA",
    bg: "bg-[#0A2615] text-[#4ADE80]",
    dot: "bg-[#4ADE80]",
  },
  PERIODO_GRACIA: {
    label: "PERIODO DE GRACIA",
    bg: "bg-[#2B1D0A] text-[#FBBF24]",
    dot: "bg-[#FBBF24]",
  },
  SUSPENDIDA: {
    label: "SUSPENDIDA",
    bg: "bg-[#2A1215] text-[#FCA5A5]",
    dot: "bg-[#FCA5A5]",
  },
};

function formatearPrecio(precio: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(precio);
}

interface ToggleSwitchProps {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: () => void;
}

function ToggleSwitch({
  checked,
  disabled,
  label,
  onChange,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#52525B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111113] disabled:cursor-wait disabled:opacity-50 ${
        checked
          ? "border-[#4ADE80]/40 bg-[#4ADE80]"
          : "border-[#3F3F46] bg-[#27272A]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow-sm transition-transform duration-150 ${
          checked
            ? "translate-x-5.5 bg-[#09090B]"
            : "translate-x-1 bg-[#A1A1AA]"
        }`}
      />
    </button>
  );
}

export function DashboardOperativo({
  local,
  categoriasIniciales,
  productosIniciales,
  promocionesIniciales,
  esSuperadmin,
  localesDisponibles,
}: DashboardOperativoProps) {
  const router = useRouter();

  // Estado local para respuesta instantánea (optimista)
  const [categorias, setCategorias] =
    useState<CategoriaDashItem[]>(categoriasIniciales);
  const [productos, setProductos] =
    useState<ProductoDashItem[]>(productosIniciales);
  const [promociones, setPromociones] =
    useState<PromocionDashItem[]>(promocionesIniciales);

  // Pestañas, búsqueda y filtros
  const [tab, setTab] = useState<"productos" | "categorias" | "promociones">(
    "productos"
  );
  const [busqueda, setBusqueda] = useState("");
  const [filtroProducto, setFiltroProducto] = useState<
    "ALL" | "DISPONIBLES" | "AGOTADOS"
  >("ALL");

  // Control de peticiones activas y errores
  const [guardandoIds, setGuardandoIds] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Mapas rápidos para saber si la categoría o subcategoría padre está oculta
  const estadoCategorias = useMemo(() => {
    const mapCat = new Map<string, boolean>();
    const mapSub = new Map<string, boolean>();
    for (const c of categorias) {
      mapCat.set(c.id, c.activa);
      for (const s of c.subcategorias) {
        mapSub.set(s.id, s.activa);
      }
    }
    return { mapCat, mapSub };
  }, [categorias]);

  // KPIs en tiempo real
  const kpis = useMemo(() => {
    const totalProductos = productos.length;
    const disponibles = productos.filter((p) => p.disponible).length;
    const agotados = totalProductos - disponibles;
    const promosActivas = promociones.filter((p) => p.activa).length;
    return { totalProductos, disponibles, agotados, promosActivas };
  }, [productos, promociones]);

  // Listas filtradas
  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (filtroProducto === "DISPONIBLES" && !p.disponible) return false;
      if (filtroProducto === "AGOTADOS" && p.disponible) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.categoriaNombre.toLowerCase().includes(q) ||
        (p.subcategoriaNombre?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [productos, busqueda, filtroProducto]);

  const categoriasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return categorias;
    return categorias.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.subcategorias.some((s) => s.nombre.toLowerCase().includes(q))
    );
  }, [categorias, busqueda]);

  const promocionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return promociones;
    return promociones.filter(
      (pr) =>
        pr.titulo.toLowerCase().includes(q) ||
        (pr.descripcion?.toLowerCase().includes(q) ?? false)
    );
  }, [promociones, busqueda]);

  // Llamada común al API con actualización optimista y rollback si falla
  async function actualizarDisponibilidad(
    tipo: "PRODUCTO" | "CATEGORIA" | "SUBCATEGORIA" | "PROMOCION",
    id: string,
    nuevoValor: boolean,
    revertir: () => void
  ) {
    const key = `${tipo}-${id}`;
    setGuardandoIds((prev) => ({ ...prev, [key]: true }));
    setError(null);

    try {
      const res = await fetch("/api/panel/disponibilidad", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, id, valor: nuevoValor }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        revertir();
        setError(data.error ?? "No se pudo guardar el cambio de disponibilidad.");
      }
    } catch {
      revertir();
      setError("Error de conexión. El cambio no se pudo guardar.");
    } finally {
      setGuardandoIds((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleToggleProducto(producto: ProductoDashItem) {
    const nuevoValor = !producto.disponible;
    setProductos((prev) =>
      prev.map((p) =>
        p.id === producto.id ? { ...p, disponible: nuevoValor } : p
      )
    );
    actualizarDisponibilidad("PRODUCTO", producto.id, nuevoValor, () => {
      setProductos((prev) =>
        prev.map((p) =>
          p.id === producto.id ? { ...p, disponible: !nuevoValor } : p
        )
      );
    });
  }

  function handleToggleCategoria(categoria: CategoriaDashItem) {
    const nuevoValor = !categoria.activa;
    setCategorias((prev) =>
      prev.map((c) =>
        c.id === categoria.id ? { ...c, activa: nuevoValor } : c
      )
    );
    actualizarDisponibilidad("CATEGORIA", categoria.id, nuevoValor, () => {
      setCategorias((prev) =>
        prev.map((c) =>
          c.id === categoria.id ? { ...c, activa: !nuevoValor } : c
        )
      );
    });
  }

  function handleToggleSubcategoria(
    categoriaId: string,
    sub: SubcategoriaDashItem
  ) {
    const nuevoValor = !sub.activa;
    const aplicar = (valor: boolean) => {
      setCategorias((prev) =>
        prev.map((c) =>
          c.id === categoriaId
            ? {
                ...c,
                subcategorias: c.subcategorias.map((s) =>
                  s.id === sub.id ? { ...s, activa: valor } : s
                ),
              }
            : c
        )
      );
    };
    aplicar(nuevoValor);
    actualizarDisponibilidad("SUBCATEGORIA", sub.id, nuevoValor, () =>
      aplicar(!nuevoValor)
    );
  }

  function handleTogglePromocion(promo: PromocionDashItem) {
    const nuevoValor = !promo.activa;
    setPromociones((prev) =>
      prev.map((pr) =>
        pr.id === promo.id ? { ...pr, activa: nuevoValor } : pr
      )
    );
    actualizarDisponibilidad("PROMOCION", promo.id, nuevoValor, () => {
      setPromociones((prev) =>
        prev.map((pr) =>
          pr.id === promo.id ? { ...pr, activa: !nuevoValor } : pr
        )
      );
    });
  }

  const badge = BADGE_SUSCRIPCION[local.estadoEfectivo];

  return (
    <div className="flex flex-col gap-6">
      {/* Selector de local exclusivo para SUPERADMIN */}
      {esSuperadmin && localesDisponibles.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#111113] px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-[#A1A1AA]">
            <Store className="h-4 w-4 shrink-0 text-[#FAFAFA]" strokeWidth={1.75} />
            <span>
              Operando Dashboard de{" "}
              <strong className="font-semibold text-[#FAFAFA]">
                {local.nombre}
              </strong>
            </span>
          </div>

          <label className="flex items-center gap-2">
            <span className="text-xs text-[#7C7C84]">Cambiar local:</span>
            <select
              value={local.slug}
              onChange={(e) =>
                router.push(`/panel?local=${encodeURIComponent(e.target.value)}`)
              }
              className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
            >
              {localesDisponibles.map((l) => (
                <option key={l.id} value={l.slug}>
                  {l.nombre} ({l.slug})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Aviso de error si falla un switch */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-4 py-3 text-sm text-[#FCA5A5]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Cerrar alerta"
            className="cursor-pointer rounded p-1 opacity-80 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Fila de 3 tarjetas KPI compactas */}
      <section
        aria-label="Resumen operativo"
        className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3"
      >
        {/* KPI 1: Suscripción */}
        <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-5 sm:p-6">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Suscripción
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.bg}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
              />
              {badge.label}
            </span>
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-6 font-semibold tracking-[-0.25px] text-[#FAFAFA] tabular-nums">
              {local.etiquetaTiempo}
            </p>
            <p className="text-xs text-[#7C7C84]">
              Local:{" "}
              <span className="font-mono text-[#A1A1AA]">{local.slug}</span>
            </p>
          </div>
        </article>

        {/* KPI 2: Disponibilidad del menú */}
        <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-5 sm:p-6">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Disponibilidad del menú
            </span>
            <UtensilsCrossed
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-6 font-semibold tracking-[-0.25px] text-[#FAFAFA] tabular-nums">
              {kpis.disponibles} / {kpis.totalProductos}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              {kpis.agotados === 0
                ? "Todos los productos disponibles"
                : kpis.agotados === 1
                  ? "1 producto marcado como agotado"
                  : `${kpis.agotados} productos marcados como agotados`}
            </p>
          </div>
        </article>

        {/* KPI 3: Promociones activas */}
        <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-5 sm:p-6">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Promociones activas
            </span>
            <Tag
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-6 font-semibold tracking-[-0.25px] text-[#FAFAFA] tabular-nums">
              {kpis.promosActivas} de {promociones.length}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Visibles en el carrusel superior
            </p>
          </div>
        </article>
      </section>

      {/* Selector de pestañas (Tabs) */}
      <div
        className="flex items-center gap-6 overflow-x-auto border-b border-[#27272A]"
        role="tablist"
        aria-label="Controles de disponibilidad"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "productos"}
          onClick={() => {
            setTab("productos");
            setBusqueda("");
          }}
          className={`relative shrink-0 cursor-pointer border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "productos"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          Productos ({productos.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "categorias"}
          onClick={() => {
            setTab("categorias");
            setBusqueda("");
          }}
          className={`relative shrink-0 cursor-pointer border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "categorias"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          Categorías y Subcategorías ({categorias.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "promociones"}
          onClick={() => {
            setTab("promociones");
            setBusqueda("");
          }}
          className={`relative shrink-0 cursor-pointer border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "promociones"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          Promociones ({promociones.length})
        </button>
      </div>

      {/* ==================== PESTAÑA 1: PRODUCTOS ==================== */}
      {tab === "productos" && (
        <section aria-label="Control rápido de productos" className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="relative flex w-full items-center md:max-w-sm">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                aria-label="Buscar platillo, bebida o categoría"
                placeholder="Buscar platillo, bebida o categoría…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full rounded-[10px] border border-[#27272A] bg-[#111113] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] transition-colors duration-150 focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none"
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filtrar disponibilidad"
            >
              {(
                [
                  { id: "ALL", label: "Todos" },
                  { id: "DISPONIBLES", label: "Disponibles" },
                  { id: "AGOTADOS", label: `Agotados (${kpis.agotados})` },
                ] as const
              ).map((f) => {
                const activo = filtroProducto === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltroProducto(f.id)}
                    aria-pressed={activo}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                      activo
                        ? "bg-white text-[#09090B]"
                        : "border border-[#27272A] bg-[#111113] text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
            {productosFiltrados.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#7C7C84]">
                {productos.length === 0
                  ? "Este local aún no tiene productos registrados en su menú."
                  : "No se encontraron productos con ese filtro."}
              </div>
            ) : (
              <ul className="divide-y divide-[#27272A]">
                {productosFiltrados.map((p) => {
                  const catActiva = estadoCategorias.mapCat.get(p.categoriaId) ?? true;
                  const subActiva = p.subcategoriaId
                    ? (estadoCategorias.mapSub.get(p.subcategoriaId) ?? true)
                    : true;
                  const bloqueadoPorSeccion = !catActiva || !subActiva;
                  const guardando = !!guardandoIds[`PRODUCTO-${p.id}`];

                  return (
                    <li
                      key={p.id}
                      className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#18181B] sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-[15px] leading-5 font-semibold text-[#FAFAFA]">
                          {p.nombre}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                          <span>
                            {p.categoriaNombre}
                            {p.subcategoriaNombre
                              ? ` · ${p.subcategoriaNombre}`
                              : ""}
                          </span>
                          {bloqueadoPorSeccion && (
                            <span className="rounded bg-[#2B1D0A] px-1.5 py-0.5 text-[11px] text-[#FBBF24]">
                              Sección oculta
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <span className="font-mono text-sm text-[#FAFAFA] tabular-nums">
                          {formatearPrecio(p.precio)}
                        </span>

                        <span
                          className={`inline-flex min-w-[88px] items-center justify-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            p.disponible
                              ? "bg-[#0A2615] text-[#4ADE80]"
                              : "bg-[#2A1215] text-[#FCA5A5]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              p.disponible ? "bg-[#4ADE80]" : "bg-[#FCA5A5]"
                            }`}
                          />
                          {p.disponible ? "Disponible" : "Agotado"}
                        </span>

                        <ToggleSwitch
                          checked={p.disponible}
                          disabled={guardando}
                          label={`Cambiar disponibilidad de ${p.nombre}`}
                          onChange={() => handleToggleProducto(p)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ==================== PESTAÑA 2: CATEGORÍAS Y SUBCATEGORÍAS ==================== */}
      {tab === "categorias" && (
        <section
          aria-label="Control rápido de categorías y subcategorías"
          className="flex flex-col gap-4"
        >
          <div className="relative flex w-full items-center md:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
              strokeWidth={1.75}
            />
            <input
              type="search"
              aria-label="Buscar categoría o subcategoría"
              placeholder="Buscar categoría o subcategoría…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-[10px] border border-[#27272A] bg-[#111113] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none"
            />
          </div>

          {categoriasFiltradas.length === 0 ? (
            <div className="rounded-2xl border border-[#27272A] bg-[#111113] px-6 py-12 text-center text-sm text-[#7C7C84]">
              No se encontraron categorías registradas.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {categoriasFiltradas.map((cat) => (
                <div
                  key={cat.id}
                  className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]"
                >
                  {/* Fila principal de Categoría */}
                  <div className="flex items-center justify-between gap-4 px-4 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#A1A1AA]">
                        <FolderTree className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-[15px] font-semibold text-[#FAFAFA]">
                          {cat.nombre}
                        </span>
                        <span className="text-xs text-[#7C7C84]">
                          {cat.totalProductos} producto(s) ·{" "}
                          {cat.subcategorias.length} subcategoría(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`hidden rounded-full px-2.5 py-0.5 text-xs font-medium sm:inline-flex ${
                          cat.activa
                            ? "bg-[#0A2615] text-[#4ADE80]"
                            : "bg-[#2A1215] text-[#FCA5A5]"
                        }`}
                      >
                        {cat.activa ? "Visible" : "Oculta"}
                      </span>
                      <ToggleSwitch
                        checked={cat.activa}
                        disabled={!!guardandoIds[`CATEGORIA-${cat.id}`]}
                        label={`Mostrar u ocultar categoría ${cat.nombre}`}
                        onChange={() => handleToggleCategoria(cat)}
                      />
                    </div>
                  </div>

                  {/* Subcategorías anidadas */}
                  {cat.subcategorias.length > 0 && (
                    <ul className="divide-y divide-[#27272A] border-t border-[#27272A] bg-[#09090B]/40">
                      {cat.subcategorias.map((sub) => (
                        <li
                          key={sub.id}
                          className="flex items-center justify-between gap-4 py-3 pr-4 pl-10 transition-colors duration-150 hover:bg-[#18181B]/70 sm:pl-14"
                        >
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium text-[#FAFAFA]">
                              {sub.nombre}
                            </span>
                            <span className="text-xs text-[#7C7C84]">
                              {sub.totalProductos} producto(s)
                              {!cat.activa ? " · Categoría padre oculta" : ""}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className={`hidden rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${
                                sub.activa
                                  ? "bg-[#0A2615] text-[#4ADE80]"
                                  : "bg-[#2A1215] text-[#FCA5A5]"
                              }`}
                            >
                              {sub.activa ? "Visible" : "Oculta"}
                            </span>
                            <ToggleSwitch
                              checked={sub.activa}
                              disabled={!!guardandoIds[`SUBCATEGORIA-${sub.id}`]}
                              label={`Mostrar u ocultar subcategoría ${sub.nombre}`}
                              onChange={() =>
                                handleToggleSubcategoria(cat.id, sub)
                              }
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ==================== PESTAÑA 3: PROMOCIONES ==================== */}
      {tab === "promociones" && (
        <section
          aria-label="Control rápido de promociones"
          className="flex flex-col gap-4"
        >
          <div className="relative flex w-full items-center md:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
              strokeWidth={1.75}
            />
            <input
              type="search"
              aria-label="Buscar promoción"
              placeholder="Buscar promoción…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-[10px] border border-[#27272A] bg-[#111113] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
            {promocionesFiltradas.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#7C7C84]">
                {promociones.length === 0
                  ? "Este local aún no tiene promociones registradas."
                  : "No se encontraron promociones con esa búsqueda."}
              </div>
            ) : (
              <ul className="divide-y divide-[#27272A]">
                {promocionesFiltradas.map((pr) => (
                  <li
                    key={pr.id}
                    className="flex flex-col justify-between gap-3 px-4 py-4 transition-colors duration-150 hover:bg-[#18181B] sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#FAFAFA]">
                          {pr.titulo}
                        </span>
                        {pr.etiquetaPrecio && (
                          <span className="rounded-md border border-[#27272A] bg-[#18181B] px-2 py-0.5 font-mono text-xs text-[#FAFAFA]">
                            {pr.etiquetaPrecio}
                          </span>
                        )}
                      </div>
                      {pr.descripcion && (
                        <p className="text-xs text-[#A1A1AA]">{pr.descripcion}</p>
                      )}
                      {pr.diasSemana.length > 0 && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-1">
                          {pr.diasSemana.map((dia) => (
                            <span
                              key={dia}
                              className="rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[11px] text-[#7C7C84]"
                            >
                              {dia}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          pr.activa
                            ? "bg-[#0A2615] text-[#4ADE80]"
                            : "bg-[#2A1215] text-[#FCA5A5]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${
                            pr.activa ? "bg-[#4ADE80]" : "bg-[#FCA5A5]"
                          }`}
                        />
                        {pr.activa ? "Activa" : "Pausada"}
                      </span>

                      <ToggleSwitch
                        checked={pr.activa}
                        disabled={!!guardandoIds[`PROMOCION-${pr.id}`]}
                        label={`Activar o pausar promoción ${pr.titulo}`}
                        onChange={() => handleTogglePromocion(pr)}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}