"use client";

import { useEffect, useMemo, useState } from "react";
import { Nfc, Search, SearchX, Sparkles, X } from "lucide-react";
import { RedesSocialesMenu } from "../RedesSocialesMenu";
import type {
  MenuPublicoProducto,
  MenuPublicoProps,
} from "../types";

interface ProductoConContexto {
  producto: MenuPublicoProducto;
  contextoCategoria: string;
}

function formatearPrecio(precio: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(precio);
}

export function PlantillaBarRestaurante({
  local,
  promociones,
  categorias,
}: MenuPublicoProps) {
  const esBlanco = local.temaMenu === "BLANCO";

  const [categoriaActivaId, setCategoriaActivaId] = useState<string>(
    categorias[0]?.id ?? ""
  );
  const [subcategoriaActivaId, setSubcategoriaActivaId] =
    useState<string>("TODAS");
  const [busquedaAbierta, setBusquedaAbierta] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [productoDetalle, setProductoDetalle] =
    useState<ProductoConContexto | null>(null);

  // Cerrar Bottom Sheet con Escape y bloquear scroll de fondo
  useEffect(() => {
    if (!productoDetalle) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProductoDetalle(null);
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [productoDetalle]);

  const categoriaActiva = useMemo(
    () => categorias.find((c) => c.id === categoriaActivaId) ?? categorias[0] ?? null,
    [categorias, categoriaActivaId]
  );

  // Al buscar texto, escaneamos toda la carta para que el cliente encuentre cualquier platillo
  const resultadosBusqueda = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return null;

    const encontrados: ProductoConContexto[] = [];
    for (const cat of categorias) {
      for (const p of cat.productosDirectos) {
        if (
          p.nombre.toLowerCase().includes(q) ||
          (p.descripcion?.toLowerCase().includes(q) ?? false) ||
          cat.nombre.toLowerCase().includes(q)
        ) {
          encontrados.push({ producto: p, contextoCategoria: cat.nombre });
        }
      }
      for (const sub of cat.subcategorias) {
        for (const p of sub.productos) {
          if (
            p.nombre.toLowerCase().includes(q) ||
            (p.descripcion?.toLowerCase().includes(q) ?? false) ||
            cat.nombre.toLowerCase().includes(q) ||
            sub.nombre.toLowerCase().includes(q)
          ) {
            encontrados.push({
              producto: p,
              contextoCategoria: `${cat.nombre} · ${sub.nombre}`,
            });
          }
        }
      }
    }
    return encontrados;
  }, [busqueda, categorias]);

  // Tokens de color dinámicos (OSCURO de Stitch vs variante BLANCO)
  const ui = esBlanco
    ? {
        bg: "bg-[#FAFAFA]",
        headerBg: "bg-[#FAFAFA]/90",
        navBg: "bg-[#FAFAFA]/95",
        surface: "bg-white",
        surfaceHover: "hover:bg-[#F4F4F5] active:bg-[#F4F4F5]",
        border: "border-[#E4E4E7]",
        textPrimary: "text-[#09090B]",
        textSecondary: "text-[#52525B]",
        textMuted: "text-[#71717A]",
        tabActive: "border-[#09090B] text-[#09090B]",
        tabIdle: "border-transparent text-[#52525B] hover:text-[#09090B]",
        pillActive: "bg-[#09090B] text-white border border-[#09090B]",
        pillIdle:
          "bg-white border border-[#E4E4E7] text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B]",
        soldoutBadge: "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]",
        promoFallbackBg: "bg-[#18181B]",
        backdrop: "bg-[#09090B]/50",
        sheetHandle: "bg-[#D4D4D8]",
        sheetClose: "bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B]",
      }
    : {
        bg: "bg-[#09090B]",
        headerBg: "bg-[#09090B]/90",
        navBg: "bg-[#09090B]/95",
        surface: "bg-[#111113]",
        surfaceHover: "hover:bg-[#18181B] active:bg-[#18181B]",
        border: "border-[#27272A]",
        textPrimary: "text-[#FAFAFA]",
        textSecondary: "text-[#A1A1AA]",
        textMuted: "text-[#7C7C84]",
        tabActive: "border-white text-[#FAFAFA]",
        tabIdle: "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]",
        pillActive: "bg-white text-[#09090B] border border-white",
        pillIdle:
          "bg-[#111113] border border-[#27272A] text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]",
        soldoutBadge: "bg-[#2A1215] border-[#EF4444]/30 text-[#FCA5A5]",
        promoFallbackBg: "bg-[#111113]",
        backdrop: "bg-[#09090B]/80",
        sheetHandle: "bg-[#27272A]",
        sheetClose: "bg-[#18181B] border-[#27272A] text-[#FAFAFA]",
      };

  function handleCambiarCategoria(catId: string) {
    setCategoriaActivaId(catId);
    setSubcategoriaActivaId("TODAS");
  }

  function renderTarjetaProducto(
    producto: MenuPublicoProducto,
    contextoCategoria: string
  ) {
    if (!producto.disponible) {
      return (
        <article
          key={producto.id}
          aria-disabled="true"
          className={`flex cursor-not-allowed items-center justify-between gap-3 rounded-2xl border p-3 opacity-55 ${ui.surface} ${ui.border}`}
        >
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
            <div className="flex flex-col gap-1">
              <h3 className={`text-[15px] leading-5 font-semibold tracking-[-0.01em] ${ui.textPrimary}`}>
                {producto.nombre}
              </h3>
              {producto.descripcion && (
                <p className={`line-clamp-2 text-[13px] leading-[18px] ${ui.textSecondary}`}>
                  {producto.descripcion}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className={`font-mono text-[15px] leading-5 font-semibold tabular-nums ${ui.textMuted}`}>
                {formatearPrecio(producto.precio)}
              </span>
              <span
                role="status"
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${ui.soldoutBadge}`}
              >
                Agotado
              </span>
            </div>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={producto.imagenResuelta}
            alt={`${producto.nombre} — Agotado`}
            loading="lazy"
            className={`h-[88px] w-[88px] shrink-0 rounded-xl border object-cover grayscale ${ui.border}`}
          />
        </article>
      );
    }

    return (
      <button
        key={producto.id}
        type="button"
        onClick={() => setProductoDetalle({ producto, contextoCategoria })}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors duration-150 ${ui.surface} ${ui.border} ${ui.surfaceHover}`}
      >
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
          <div className="flex flex-col gap-1">
            <h3 className={`text-[15px] leading-5 font-semibold tracking-[-0.01em] ${ui.textPrimary}`}>
              {producto.nombre}
            </h3>
            {producto.descripcion && (
              <p className={`line-clamp-2 text-[13px] leading-[18px] ${ui.textSecondary}`}>
                {producto.descripcion}
              </p>
            )}
          </div>
          <span className={`pt-1 font-mono text-[15px] leading-5 font-semibold tabular-nums ${ui.textPrimary}`}>
            {formatearPrecio(producto.precio)}
          </span>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={producto.imagenResuelta}
          alt={producto.nombre}
          loading="lazy"
          className={`h-[88px] w-[88px] shrink-0 rounded-xl border object-cover ${ui.border}`}
        />
      </button>
    );
  }

  return (
    <div className={`min-h-screen w-full antialiased ${ui.bg} ${ui.textPrimary}`}>
      <div className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col">
        {/* 1. HEADER COMPACTO Y LIMPIO */}
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-md ${ui.headerBg} ${ui.border}`}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col">
              <h1 className="truncate text-[18px] leading-[22px] font-bold tracking-[-0.02em]">
                {local.nombre}
              </h1>
              <div className={`mt-0.5 flex items-center gap-1 ${ui.textMuted}`}>
                <Nfc className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs font-medium">Menú digital</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setBusquedaAbierta((prev) => {
                  if (prev) setBusqueda("");
                  return !prev;
                });
              }}
              aria-label={busquedaAbierta ? "Cerrar búsqueda" : "Buscar en el menú"}
              aria-expanded={busquedaAbierta}
              className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors duration-150 ${ui.surface} ${ui.border} ${ui.textPrimary} ${ui.surfaceHover}`}
            >
              {busquedaAbierta ? (
                <X className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Search className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>

          {busquedaAbierta && (
            <div className="px-4 pb-3">
              <div className="relative flex items-center">
                <Search
                  className={`pointer-events-none absolute left-3 h-4 w-4 ${ui.textMuted}`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  autoFocus
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar platillos o bebidas..."
                  aria-label="Buscar platillos o bebidas"
                  className={`w-full rounded-xl border py-2 pr-9 pl-9 text-[13px] transition-colors focus:outline-none ${ui.surface} ${ui.border} ${ui.textPrimary} placeholder:text-[#7C7C84]`}
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    aria-label="Limpiar búsqueda"
                    className={`absolute right-2 cursor-pointer p-1 ${ui.textMuted}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        <main className="flex flex-1 flex-col">
          {/* 2. CARRUSEL "PROMOCIONES DE HOY" */}
          {!resultadosBusqueda && promociones.length > 0 && (
            <section
              aria-labelledby="promo-section-title"
              className="flex flex-col gap-2 pt-4 pb-3"
            >
              <div className="flex items-center gap-2 px-4">
                <Sparkles
                  className={`h-3.5 w-3.5 shrink-0 ${ui.textSecondary}`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <h2
                  id="promo-section-title"
                  className={`text-[13px] font-medium ${ui.textSecondary}`}
                >
                  Promociones de hoy
                </h2>
              </div>

              <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {promociones.map((promo) => (
                  <article
                    key={promo.id}
                    className={`relative h-[156px] w-[82%] shrink-0 snap-start overflow-hidden rounded-2xl border ${
                      promo.imagenUrl
                        ? "border-[#27272A] bg-[#111113]"
                        : `${ui.border} ${ui.promoFallbackBg}`
                    }`}
                  >
                    {promo.imagenUrl && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={promo.imagenUrl}
                          alt={promo.titulo}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/60 to-transparent" />
                      </>
                    )}

                    <div className="relative z-10 flex h-full flex-col justify-between p-3">
                      <div className="flex items-start justify-between">
                        {promo.etiquetaPrecio ? (
                          <span
                            role="status"
                            className="inline-flex items-center rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-[#09090B] tabular-nums"
                          >
                            {promo.etiquetaPrecio}
                          </span>
                        ) : (
                          <span />
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <h3 className="text-[16px] leading-tight font-semibold tracking-[-0.01em] text-[#FAFAFA]">
                          {promo.titulo}
                        </h3>
                        {promo.descripcion && (
                          <p className="truncate text-[13px] leading-[18px] text-[#D4D4D8]">
                            {promo.descripcion}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 3. NAVEGACIÓN FIJA EN 2 NIVELES (OCULTA MIENTRAS SE BUSCA) */}
          {!resultadosBusqueda && categorias.length > 0 && (
            <nav
              aria-label="Navegación del menú"
              className={`sticky z-20 border-b backdrop-blur-md ${
                busquedaAbierta ? "top-[116px]" : "top-[65px]"
              } ${ui.navBg} ${ui.border}`}
            >
              {/* Nivel 1: Categorías principales */}
              <div
                role="tablist"
                aria-label="Categorías principales"
                className={`flex items-center gap-4 overflow-x-auto border-b px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${ui.border}`}
              >
                {categorias.map((cat) => {
                  const seleccionada = cat.id === categoriaActiva?.id;
                  return (
                    <button
                      key={cat.id}
                      role="tab"
                      type="button"
                      aria-selected={seleccionada}
                      onClick={() => handleCambiarCategoria(cat.id)}
                      className={`cursor-pointer border-b-2 py-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                        seleccionada ? ui.tabActive : ui.tabIdle
                      }`}
                    >
                      {cat.nombre}
                    </button>
                  );
                })}
              </div>

              {/* Nivel 2: Subcategorías (solo si la categoría activa tiene) */}
              {categoriaActiva && categoriaActiva.subcategorias.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={() => setSubcategoriaActivaId("TODAS")}
                    className={`inline-flex cursor-pointer items-center justify-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                      subcategoriaActivaId === "TODAS"
                        ? ui.pillActive
                        : ui.pillIdle
                    }`}
                  >
                    Todas
                  </button>
                  {categoriaActiva.subcategorias.map((sub) => {
                    const activa = subcategoriaActivaId === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSubcategoriaActivaId(sub.id)}
                        className={`inline-flex cursor-pointer items-center justify-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                          activa ? ui.pillActive : ui.pillIdle
                        }`}
                      >
                        {sub.nombre}
                      </button>
                    );
                  })}
                </div>
              )}
            </nav>
          )}

          {/* 4. LISTADO DE PRODUCTOS */}
          <div className="flex flex-1 flex-col gap-6 px-4 py-4">
            {resultadosBusqueda ? (
              resultadosBusqueda.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                  <SearchX className={`h-6 w-6 ${ui.textMuted}`} aria-hidden="true" />
                  <p className={`text-[13px] ${ui.textSecondary}`}>
                    No encontramos platillos con &ldquo;{busqueda.trim()}&rdquo;.
                  </p>
                </div>
              ) : (
                <section className="flex flex-col gap-2.5">
                  <h2 className={`pb-1 text-xs font-semibold tracking-[0.08em] uppercase ${ui.textMuted}`}>
                    Resultados ({resultadosBusqueda.length})
                  </h2>
                  {resultadosBusqueda.map(({ producto, contextoCategoria }) =>
                    renderTarjetaProducto(producto, contextoCategoria)
                  )}
                </section>
              )
            ) : !categoriaActiva ? (
              <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                <p className={`text-sm ${ui.textSecondary}`}>
                  Este establecimiento aún no tiene productos visibles en su menú.
                </p>
              </div>
            ) : (
              <>
                {/* Productos directos bajo la categoría (sin subcategoría) */}
                {subcategoriaActivaId === "TODAS" &&
                  categoriaActiva.productosDirectos.length > 0 && (
                    <section className="flex flex-col gap-2.5">
                      {categoriaActiva.subcategorias.length > 0 && (
                        <h2
                          className={`pb-1 text-xs font-semibold tracking-[0.08em] uppercase ${ui.textMuted}`}
                        >
                          {categoriaActiva.nombre}
                        </h2>
                      )}
                      {categoriaActiva.productosDirectos.map((p) =>
                        renderTarjetaProducto(p, categoriaActiva.nombre)
                      )}
                    </section>
                  )}

                {/* Subcategorías */}
                {categoriaActiva.subcategorias
                  .filter(
                    (sub) =>
                      subcategoriaActivaId === "TODAS" ||
                      sub.id === subcategoriaActivaId
                  )
                  .map((sub) => (
                    <section key={sub.id} className="flex flex-col gap-2.5">
                      <h2
                        className={`pb-1 text-xs font-semibold tracking-[0.08em] uppercase ${ui.textMuted}`}
                      >
                        {sub.nombre}
                      </h2>
                      {sub.productos.map((p) =>
                        renderTarjetaProducto(
                          p,
                          `${categoriaActiva.nombre} · ${sub.nombre}`
                        )
                      )}
                    </section>
                  ))}
              </>
            )}
          </div>
        </main>
        <RedesSocialesMenu
  instagramUrl={local.instagramUrl}
  facebookUrl={local.facebookUrl}
  googleMapsUrl={local.googleMapsUrl}
  variante={esBlanco ? "bar-blanco" : "bar-oscuro"}
/>

        {/* 5. PIE DE PÁGINA MÍNIMO */}
        <footer className={`border-t px-4 py-6 text-center ${ui.border}`}>
          <p className={`text-xs font-medium ${ui.textMuted}`}>
            Precios en MXN · IVA incluido
          </p>
        </footer>

        {/* BOTTOM SHEET DE DETALLE (100% CONSULTA) */}
        {productoDetalle && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setProductoDetalle(null);
            }}
            className={`fixed inset-0 z-40 flex items-end justify-center backdrop-blur-sm ${ui.backdrop}`}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="sheet-title"
              className={`flex w-full max-w-[440px] flex-col overflow-hidden rounded-t-3xl border-t shadow-2xl ${ui.surface} ${ui.border}`}
            >
              <div className="relative flex items-center justify-center px-4 pt-3 pb-2">
                <div className={`h-1 w-10 rounded-full ${ui.sheetHandle}`} />
                <button
                  type="button"
                  onClick={() => setProductoDetalle(null)}
                  aria-label="Cerrar detalle"
                  className={`absolute top-2 right-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80 ${ui.sheetClose}`}
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="px-4 pt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={productoDetalle.producto.imagenResuelta}
                  alt={productoDetalle.producto.nombre}
                  className={`aspect-[16/10] w-full rounded-2xl border object-cover ${ui.border}`}
                />
              </div>

              <div className="flex flex-col gap-2 p-4 pb-6">
                <span
                  className={`text-xs font-semibold tracking-[0.08em] uppercase ${ui.textMuted}`}
                >
                  {productoDetalle.contextoCategoria}
                </span>
                <h2
                  id="sheet-title"
                  className="text-[20px] leading-[26px] font-bold tracking-[-0.02em]"
                >
                  {productoDetalle.producto.nombre}
                </h2>
                {productoDetalle.producto.descripcion && (
                  <p className={`text-[13px] leading-[18px] text-pretty ${ui.textSecondary}`}>
                    {productoDetalle.producto.descripcion}
                  </p>
                )}
                <div
                  className={`mt-1 flex items-baseline justify-between border-t pt-3 ${ui.border}`}
                >
                  <span className="font-mono text-[20px] leading-[26px] font-bold tabular-nums">
                    {formatearPrecio(productoDetalle.producto.precio)}
                  </span>
                  <span className={`text-xs font-medium ${ui.textMuted}`}>
                    MXN · IVA incluido
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}