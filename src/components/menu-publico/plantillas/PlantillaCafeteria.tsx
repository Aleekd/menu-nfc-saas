"use client";

import { useEffect, useMemo, useState } from "react";
import { Playfair_Display } from "next/font/google";
import { Coffee, Search, Sparkles, X } from "lucide-react";
import type { MenuPublicoProducto, MenuPublicoProps } from "../types";
import { RedesSocialesMenu } from "../RedesSocialesMenu";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

interface ProductoDetalleState {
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

export function PlantillaCafeteria({
  local,
  promociones,
  categorias,
}: MenuPublicoProps) {
  const esOscuro = local.temaMenu === "OSCURO";

  const [categoriaActivaId, setCategoriaActivaId] = useState<string>(
    categorias[0]?.id ?? ""
  );
  const [busqueda, setBusqueda] = useState("");
  const [productoDetalle, setProductoDetalle] =
    useState<ProductoDetalleState | null>(null);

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

  // Búsqueda global en vivo sobre toda la carta
  const resultadosBusqueda = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return null;

    const encontrados: ProductoDetalleState[] = [];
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

  // Tokens dinámicos (Tema Blanco editorial de Stitch vs variante Oscuro espresso)
  const ui = esOscuro
    ? {
        bg: "bg-[#141210]",
        navBg: "bg-[#141210]/95",
        surface: "bg-[#1C1917]",
        secondaryContainer: "bg-[#292524]",
        border: "border-[#292524]",
        borderHover: "hover:border-[#44403C]",
        divider: "bg-[#292524]",
        textPrimary: "text-[#FAF9F6]",
        textVariant: "text-[#D6D3D1]",
        textMuted: "text-[#A8A29E]",
        textSubtle: "text-[#78716C]",
        pillActive: "bg-[#FAF9F6] text-[#1C1917] border-[#FAF9F6]",
        pillIdle:
          "bg-[#1C1917] text-[#D6D3D1] border-[#292524] hover:border-[#FAF9F6] hover:text-[#FAF9F6]",
        soldoutBadge: "bg-[#2A1215] text-[#FCA5A5] border-[#EF4444]/40",
        soldoutOverlay: "bg-[#141210]/35",
        backdrop: "bg-[#09090B]/70",
        sheetHandle: "bg-[#44403C]",
        sheetClose: "bg-[#292524] text-[#D6D3D1] border-[#44403C] hover:text-[#FAF9F6]",
      }
    : {
        bg: "bg-[#FAF9F6]",
        navBg: "bg-[#FAF9F6]/95",
        surface: "bg-[#FFFFFF]",
        secondaryContainer: "bg-[#F5F2EB]",
        border: "border-[#E7E5E4]",
        borderHover: "hover:border-[#D6D3D1]",
        divider: "bg-[#E7E5E4]",
        textPrimary: "text-[#1C1917]",
        textVariant: "text-[#57534E]",
        textMuted: "text-[#78716C]",
        textSubtle: "text-[#A8A29E]",
        pillActive: "bg-[#1C1917] text-[#FAF9F6] border-[#1C1917]",
        pillIdle:
          "bg-[#FFFFFF] text-[#57534E] border-[#E7E5E4] hover:border-[#1C1917] hover:text-[#1C1917]",
        soldoutBadge: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
        soldoutOverlay: "bg-[#FFFFFF]/30",
        backdrop: "bg-[#1C1917]/35",
        sheetHandle: "bg-[#D6D3D1]",
        sheetClose: "bg-[#FAF9F6] text-[#57534E] border-[#E7E5E4] hover:text-[#1C1917]",
      };

  function handleSeleccionarCategoria(catId: string) {
    setCategoriaActivaId(catId);
    const destino = document.getElementById(`sec-cat-${catId}`);
    if (destino) {
      destino.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderTarjetaGrid(
    producto: MenuPublicoProducto,
    contextoCategoria: string
  ) {
    const agotado = !producto.disponible;

    return (
      <button
        key={producto.id}
        type="button"
        onClick={() => setProductoDetalle({ producto, contextoCategoria })}
        className={`flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border text-left shadow-xs transition-colors duration-150 ${ui.surface} ${ui.border} ${ui.borderHover}`}
      >
        <div
          className={`relative aspect-[4/3] w-full overflow-hidden ${ui.secondaryContainer}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={producto.imagenResuelta}
            alt={agotado ? `${producto.nombre} — Agotado` : producto.nombre}
            loading="lazy"
            className={`h-full w-full object-cover ${
              agotado ? "opacity-65 grayscale-[30%]" : ""
            }`}
          />
          {agotado && (
            <>
              <div
                className={`absolute inset-0 ${ui.soldoutOverlay}`}
                aria-hidden="true"
              />
              <span
                role="status"
                className={`absolute top-2 left-2 z-10 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${ui.soldoutBadge}`}
              >
                Agotado
              </span>
            </>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-1 p-3">
          <h3
            className={`line-clamp-2 text-[14px] leading-[19px] font-semibold ${
              agotado ? ui.textVariant : ui.textPrimary
            }`}
          >
            {producto.nombre}
          </h3>
          {producto.descripcion && (
            <p className={`truncate text-xs leading-[17px] ${ui.textMuted}`}>
              {producto.descripcion}
            </p>
          )}
          <span
            className={`mt-auto pt-1 text-[14px] leading-[19px] font-semibold tabular-nums ${
              agotado ? ui.textMuted : ui.textPrimary
            }`}
          >
            {formatearPrecio(producto.precio)}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div className={`min-h-screen w-full antialiased ${ui.bg} ${ui.textPrimary}`}>
      <div className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col">
        {/* 1. HEADER EDITORIAL CON AIRE */}
        <header className="flex flex-col items-center gap-4 px-4 pt-8 pb-4 text-center">
          <div className="flex flex-col items-center gap-1">
            <h1
              className={`${playfair.className} text-[28px] leading-[34px] font-semibold tracking-[-0.5px] text-balance`}
            >
              {local.nombre}
            </h1>
            <p
              className={`text-xs leading-[14px] font-medium tracking-[2px] uppercase ${ui.textMuted}`}
            >
              MENÚ DIGITAL
            </p>
          </div>

          {/* Barra de búsqueda sutil redondeada */}
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className={`relative flex h-11 w-full items-center rounded-full border px-4 shadow-xs transition-colors duration-150 ${ui.surface} ${ui.border} focus-within:border-current`}
          >
            <Search
              className={`mr-2 h-4 w-4 shrink-0 ${ui.textSubtle}`}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              aria-label={`Buscar en el menú de ${local.nombre}`}
              placeholder="¿Qué se te antoja hoy?"
              className={`w-full border-0 bg-transparent p-0 text-xs focus:ring-0 focus:outline-none ${ui.textPrimary} placeholder:text-[#A8A29E]`}
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                aria-label="Limpiar búsqueda"
                className={`ml-1 cursor-pointer transition-colors ${ui.textSubtle} hover:opacity-80`}
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </form>
        </header>

        {/* 2. SECCIÓN DESTACADA "ESPECIALES DE HOY" */}
        {!resultadosBusqueda && promociones.length > 0 && (
          <section
            aria-labelledby="especiales-heading"
            className="flex flex-col gap-3 pt-1 pb-4"
          >
            <div className="px-4">
              <h2
                id="especiales-heading"
                className={`text-[13px] leading-[18px] font-medium ${ui.textVariant}`}
              >
                Especiales de hoy
              </h2>
            </div>

            <div className="flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {promociones.map((promo) => (
                <article
                  key={promo.id}
                  className={`flex w-[308px] shrink-0 snap-start items-center gap-3 rounded-2xl border p-3 shadow-xs ${ui.surface} ${ui.border}`}
                >
                  {promo.imagenUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={promo.imagenUrl}
                      alt={promo.titulo}
                      className={`h-[92px] w-[92px] shrink-0 rounded-xl object-cover ${ui.secondaryContainer}`}
                    />
                  ) : (
                    <div
                      className={`flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-xl ${ui.secondaryContainer} ${ui.textMuted}`}
                    >
                      <Sparkles className="h-6 w-6" strokeWidth={1.5} />
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    {promo.etiquetaPrecio && (
                      <span
                        className={`inline-flex self-start items-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${ui.secondaryContainer} ${ui.textPrimary}`}
                      >
                        {promo.etiquetaPrecio}
                      </span>
                    )}
                    <h3 className="text-[15px] leading-snug font-semibold tracking-[-0.15px] text-balance">
                      {promo.titulo}
                    </h3>
                    {promo.descripcion && (
                      <p
                        className={`line-clamp-2 text-xs leading-snug text-pretty ${ui.textMuted}`}
                      >
                        {promo.descripcion}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 3. NAVEGACIÓN DE CATEGORÍAS (STICKY) */}
        {!resultadosBusqueda && categorias.length > 0 && (
          <nav
            aria-label="Categorías del menú"
            className={`sticky top-0 z-20 border-b px-4 py-3 backdrop-blur ${ui.navBg} ${ui.border}`}
          >
            <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categorias.map((cat) => {
                const activa = cat.id === categoriaActivaId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={activa}
                    onClick={() => handleSeleccionarCategoria(cat.id)}
                    className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border px-4 py-2 text-[13px] leading-[18px] font-medium whitespace-nowrap transition-colors duration-150 ${
                      activa ? ui.pillActive : ui.pillIdle
                    }`}
                  >
                    {cat.nombre}
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* 4. CONTENIDO EN CUADRÍCULA VISUAL DE 2 COLUMNAS */}
        <main className="flex flex-1 flex-col gap-7 px-4 pt-6 pb-8">
          {resultadosBusqueda ? (
            resultadosBusqueda.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <Coffee
                  className={`h-6 w-6 ${ui.textSubtle}`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <p className={`text-sm ${ui.textVariant}`}>
                  No encontramos coincidencias para &ldquo;{busqueda.trim()}
                  &rdquo;.
                </p>
              </div>
            ) : (
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <h2
                    className={`${playfair.className} shrink-0 text-[20px] leading-[26px] font-medium tracking-[-0.2px]`}
                  >
                    Resultados ({resultadosBusqueda.length})
                  </h2>
                  <div className={`h-px flex-1 ${ui.divider}`} aria-hidden="true" />
                </div>
                <div className="grid grid-cols-2 items-stretch gap-3">
                  {resultadosBusqueda.map(({ producto, contextoCategoria }) =>
                    renderTarjetaGrid(producto, contextoCategoria)
                  )}
                </div>
              </section>
            )
          ) : categorias.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Coffee
                className={`h-6 w-6 ${ui.textSubtle}`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className={`text-sm ${ui.textVariant}`}>
                Este establecimiento aún no tiene productos visibles en su menú.
              </p>
            </div>
          ) : (
            categorias.map((cat) => (
              <div
                key={cat.id}
                id={`sec-cat-${cat.id}`}
                className="flex scroll-mt-20 flex-col gap-6"
              >
                {/* Productos directos bajo la categoría */}
                {cat.productosDirectos.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <h2
                        className={`${playfair.className} shrink-0 text-[20px] leading-[26px] font-medium tracking-[-0.2px]`}
                      >
                        {cat.nombre}
                      </h2>
                      <div
                        className={`h-px flex-1 ${ui.divider}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="grid grid-cols-2 items-stretch gap-3">
                      {cat.productosDirectos.map((p) =>
                        renderTarjetaGrid(p, cat.nombre)
                      )}
                    </div>
                  </section>
                )}

                {/* Subcategorías como separadores editoriales Serif */}
                {cat.subcategorias.map((sub) => (
                  <section key={sub.id} className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <h2
                        className={`${playfair.className} shrink-0 text-[20px] leading-[26px] font-medium tracking-[-0.2px]`}
                      >
                        {sub.nombre}
                      </h2>
                      <div
                        className={`h-px flex-1 ${ui.divider}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="grid grid-cols-2 items-stretch gap-3">
                      {sub.productos.map((p) =>
                        renderTarjetaGrid(p, `${cat.nombre} · ${sub.nombre}`)
                      )}
                    </div>
                  </section>
                ))}
              </div>
            ))
          )}
        </main>
<RedesSocialesMenu
  instagramUrl={local.instagramUrl}
  facebookUrl={local.facebookUrl}
  googleMapsUrl={local.googleMapsUrl}
  variante={esOscuro ? "cafe-oscuro" : "cafe-blanco"}
/>
        {/* 5. FOOTER EDITORIAL MINIMALISTA */}
        <footer className={`border-t px-4 py-6 text-center ${ui.border}`}>
          <p className={`text-xs font-medium ${ui.textMuted}`}>
            Precios en MXN · IVA incluido
          </p>
        </footer>
      </div>

      {/* BOTTOM SHEET DE DETALLE DE PRODUCTO (100% CONSULTA) */}
      {productoDetalle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cafe-sheet-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProductoDetalle(null);
          }}
          className={`fixed inset-0 z-50 flex items-end justify-center backdrop-blur-[2px] ${ui.backdrop}`}
        >
          <div
            className={`flex w-full max-w-[440px] flex-col overflow-hidden rounded-t-3xl border-t shadow-2xl ${ui.surface} ${ui.border}`}
          >
            <div className="relative flex items-center justify-center px-4 pt-3 pb-2">
              <div
                className={`h-1 w-10 rounded-full ${ui.sheetHandle}`}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setProductoDetalle(null)}
                aria-label="Cerrar detalle del producto"
                className={`absolute top-2 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors duration-150 ${ui.sheetClose}`}
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-4">
              <div
                className={`relative aspect-[4/3] w-full overflow-hidden rounded-2xl ${ui.secondaryContainer}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={productoDetalle.producto.imagenResuelta}
                  alt={productoDetalle.producto.nombre}
                  className={`h-full w-full object-cover ${
                    !productoDetalle.producto.disponible ? "opacity-65" : ""
                  }`}
                />
                {!productoDetalle.producto.disponible && (
                  <span
                    className={`absolute top-3 left-3 inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${ui.soldoutBadge}`}
                  >
                    Agotado
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 p-4 pb-8">
              <span
                className={`text-[11px] font-medium tracking-[1.5px] uppercase ${ui.textMuted}`}
              >
                {productoDetalle.contextoCategoria}
              </span>
              <div className="flex items-baseline justify-between gap-3">
                <h2
                  id="cafe-sheet-title"
                  className={`${playfair.className} text-[20px] leading-[26px] font-medium tracking-[-0.2px]`}
                >
                  {productoDetalle.producto.nombre}
                </h2>
                <span className="shrink-0 text-[15px] leading-5 font-semibold tabular-nums">
                  {formatearPrecio(productoDetalle.producto.precio)}
                </span>
              </div>
              {productoDetalle.producto.descripcion && (
                <p
                  className={`text-sm leading-[21px] text-pretty ${ui.textVariant}`}
                >
                  {productoDetalle.producto.descripcion}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}