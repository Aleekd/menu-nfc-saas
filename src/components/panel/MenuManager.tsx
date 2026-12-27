"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  FolderTree,
  Image as ImageIcon,
  Loader2,
  Moon,
  Palette,
  Pencil,
  Plus,
  Search,
  Store,
  Sun,
  Tag,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { TemaMenu, TipoImagenCategoria } from "@prisma/client";

export interface LocalMenuSelectorItem {
  id: string;
  nombre: string;
  slug: string;
}

export interface SubcategoriaMenuItem {
  id: string;
  categoriaId: string;
  nombre: string;
  tipoImagenDefault: TipoImagenCategoria | null;
  orden: number;
  activa: boolean;
  totalProductos: number;
}

export interface CategoriaMenuItem {
  id: string;
  nombre: string;
  tipoImagenDefault: TipoImagenCategoria;
  orden: number;
  activa: boolean;
  totalProductos: number;
  subcategorias: SubcategoriaMenuItem[];
}

export interface ProductoMenuItem {
  id: string;
  categoriaId: string;
  categoriaNombre: string;
  subcategoriaId: string | null;
  subcategoriaNombre: string | null;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
  disponible: boolean;
  orden: number;
}

export interface PromocionMenuItem {
  id: string;
  titulo: string;
  descripcion: string | null;
  etiquetaPrecio: string | null;
  imagenUrl: string | null;
  diasSemana: string[];
  activa: boolean;
  orden: number;
}

export interface LocalMenuData {
  id: string;
  nombre: string;
  slug: string;
  temaMenu: TemaMenu;
}

interface MenuManagerProps {
  local: LocalMenuData;
  categorias: CategoriaMenuItem[];
  productos: ProductoMenuItem[];
  promociones: PromocionMenuItem[];
  esSuperadmin: boolean;
  localesDisponibles: LocalMenuSelectorItem[];
}

const TIPOS_IMAGEN: { value: TipoImagenCategoria; label: string }[] = [
  { value: "COMIDA", label: "Comida (platos fuertes)" },
  { value: "ENTRADAS", label: "Entradas / Botanas" },
  { value: "BEBIDAS", label: "Bebidas / Cócteles" },
  { value: "POSTRES", label: "Postres" },
];

const TIPO_IMAGEN_CORTO: Record<TipoImagenCategoria, string> = {
  COMIDA: "Comida",
  ENTRADAS: "Entradas",
  BEBIDAS: "Bebidas",
  POSTRES: "Postres",
};

const DIAS_SEMANA = [
  { id: "LUN", label: "Lun" },
  { id: "MAR", label: "Mar" },
  { id: "MIE", label: "Mié" },
  { id: "JUE", label: "Jue" },
  { id: "VIE", label: "Vie" },
  { id: "SAB", label: "Sáb" },
  { id: "DOM", label: "Dom" },
] as const;

function formatearPrecio(precio: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(precio);
}

type ConfirmDeleteTarget = {
  tipo: "categoria" | "subcategoria" | "producto" | "promocion";
  id: string;
  nombre: string;
  advertencia: string;
};

export function MenuManager({
  local,
  categorias,
  productos,
  promociones,
  esSuperadmin,
  localesDisponibles,
}: MenuManagerProps) {
  const router = useRouter();

  // Pestañas y filtros
  const [tab, setTab] = useState<
    "productos" | "categorias" | "promociones" | "tema"
  >("productos");
  const [busqueda, setBusqueda] = useState("");
  const [filtroCatId, setFiltroCatId] = useState("ALL");

  // Feedback global
  const [aviso, setAviso] = useState<{
    tipo: "ok" | "error";
    texto: string;
  } | null>(null);

  // Estado del tema
  const [guardandoTema, setGuardandoTema] = useState(false);

  // --- Modal Categoría ---
  const [modalCatAbierto, setModalCatAbierto] = useState(false);
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catNombre, setCatNombre] = useState("");
  const [catTipoImg, setCatTipoImg] = useState<TipoImagenCategoria>("COMIDA");
  const [catOrden, setCatOrden] = useState("0");
  const [catActiva, setCatActiva] = useState(true);
  const [catGuardando, setCatGuardando] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  // --- Modal Subcategoría ---
  const [modalSubAbierto, setModalSubAbierto] = useState(false);
  const [subEditId, setSubEditId] = useState<string | null>(null);
  const [subCatId, setSubCatId] = useState("");
  const [subNombre, setSubNombre] = useState("");
  const [subTipoImg, setSubTipoImg] = useState<"" | TipoImagenCategoria>("");
  const [subOrden, setSubOrden] = useState("0");
  const [subActiva, setSubActiva] = useState(true);
  const [subGuardando, setSubGuardando] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  // --- Modal Producto ---
  const [modalProdAbierto, setModalProdAbierto] = useState(false);
  const [prodEditId, setProdEditId] = useState<string | null>(null);
  const [prodCatId, setProdCatId] = useState("");
  const [prodSubId, setProdSubId] = useState("");
  const [prodNombre, setProdNombre] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrecio, setProdPrecio] = useState("");
  const [prodImgUrl, setProdImgUrl] = useState("");
  const [prodOrden, setProdOrden] = useState("0");
  const [prodDisponible, setProdDisponible] = useState(true);
  const [prodSubiendoImg, setProdSubiendoImg] = useState(false);
  const [prodGuardando, setProdGuardando] = useState(false);
  const [prodError, setProdError] = useState<string | null>(null);

  // --- Modal Promoción ---
  const [modalPromoAbierto, setModalPromoAbierto] = useState(false);
  const [promoEditId, setPromoEditId] = useState<string | null>(null);
  const [promoTitulo, setPromoTitulo] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [promoEtiqueta, setPromoEtiqueta] = useState("");
  const [promoImgUrl, setPromoImgUrl] = useState("");
  const [promoDias, setPromoDias] = useState<string[]>([]);
  const [promoOrden, setPromoOrden] = useState("0");
  const [promoActiva, setPromoActiva] = useState(true);
  const [promoSubiendoImg, setPromoSubiendoImg] = useState(false);
  const [promoGuardando, setPromoGuardando] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  // --- Modal Confirmar Eliminación ---
  const [deleteTarget, setDeleteTarget] = useState<ConfirmDeleteTarget | null>(
    null
  );
  const [eliminando, setEliminando] = useState(false);

  // Subcategorías disponibles según la categoría elegida en el modal de producto
  const subcategoriasDeProdCat = useMemo(() => {
    const cat = categorias.find((c) => c.id === prodCatId);
    return cat?.subcategorias ?? [];
  }, [categorias, prodCatId]);

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (filtroCatId !== "ALL" && p.categoriaId !== filtroCatId) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.categoriaNombre.toLowerCase().includes(q) ||
        (p.subcategoriaNombre?.toLowerCase().includes(q) ?? false) ||
        (p.descripcion?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [productos, busqueda, filtroCatId]);

  // Helper común para subir imagen a Supabase Storage
  async function subirImagen(
    file: File,
    carpeta: "productos" | "promociones"
  ): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("carpeta", carpeta);
    formData.append("localId", local.id);

    try {
      const res = await fetch("/api/panel/menu/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error ?? "No se pudo subir la imagen." };
      }
      return { ok: true, url: data.url };
    } catch {
      return { ok: false, error: "Error de conexión al subir la imagen." };
    }
  }

  // ==================== TEMA DEL MENÚ ====================
  async function handleCambiarTema(temaMenu: TemaMenu) {
    if (temaMenu === local.temaMenu || guardandoTema) return;
    setGuardandoTema(true);
    setAviso(null);
    try {
      const res = await fetch("/api/panel/menu/tema", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localId: local.id, temaMenu }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAviso({
          tipo: "error",
          texto: data.error ?? "No se pudo actualizar el tema.",
        });
        return;
      }
      setAviso({
        tipo: "ok",
        texto: `Tema del menú público cambiado a ${temaMenu === "OSCURO" ? "Oscuro" : "Blanco"}.`,
      });
      router.refresh();
    } catch {
      setAviso({ tipo: "error", texto: "Error de conexión al guardar tema." });
    } finally {
      setGuardandoTema(false);
    }
  }

  // ==================== CATEGORÍAS ====================
  function abrirCrearCategoria() {
    setCatEditId(null);
    setCatNombre("");
    setCatTipoImg("COMIDA");
    setCatOrden(String(categorias.length));
    setCatActiva(true);
    setCatError(null);
    setModalCatAbierto(true);
  }

  function abrirEditarCategoria(cat: CategoriaMenuItem) {
    setCatEditId(cat.id);
    setCatNombre(cat.nombre);
    setCatTipoImg(cat.tipoImagenDefault);
    setCatOrden(String(cat.orden));
    setCatActiva(cat.activa);
    setCatError(null);
    setModalCatAbierto(true);
  }

  async function handleGuardarCategoria(e: React.FormEvent) {
    e.preventDefault();
    setCatError(null);
    setCatGuardando(true);
    try {
      const url = catEditId
        ? `/api/panel/menu/categorias/${catEditId}`
        : "/api/panel/menu/categorias";
      const res = await fetch(url, {
        method: catEditId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localId: local.id,
          nombre: catNombre,
          tipoImagenDefault: catTipoImg,
          orden: Number(catOrden),
          activa: catActiva,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCatError(data.error ?? "No se pudo guardar la categoría.");
        return;
      }
      setModalCatAbierto(false);
      setAviso({
        tipo: "ok",
        texto: catEditId
          ? `Categoría "${catNombre.trim()}" actualizada.`
          : `Categoría "${catNombre.trim()}" creada.`,
      });
      router.refresh();
    } catch {
      setCatError("Error de conexión con el servidor.");
    } finally {
      setCatGuardando(false);
    }
  }

  // ==================== SUBCATEGORÍAS ====================
  function abrirCrearSubcategoria(categoriaIdInicial?: string) {
    const catId = categoriaIdInicial ?? categorias[0]?.id ?? "";
    const catObj = categorias.find((c) => c.id === catId);
    setSubEditId(null);
    setSubCatId(catId);
    setSubNombre("");
    setSubTipoImg("");
    setSubOrden(String(catObj?.subcategorias.length ?? 0));
    setSubActiva(true);
    setSubError(null);
    setModalSubAbierto(true);
  }

  function abrirEditarSubcategoria(sub: SubcategoriaMenuItem) {
    setSubEditId(sub.id);
    setSubCatId(sub.categoriaId);
    setSubNombre(sub.nombre);
    setSubTipoImg(sub.tipoImagenDefault ?? "");
    setSubOrden(String(sub.orden));
    setSubActiva(sub.activa);
    setSubError(null);
    setModalSubAbierto(true);
  }

  async function handleGuardarSubcategoria(e: React.FormEvent) {
    e.preventDefault();
    setSubError(null);
    setSubGuardando(true);
    try {
      const url = subEditId
        ? `/api/panel/menu/subcategorias/${subEditId}`
        : "/api/panel/menu/subcategorias";
      const res = await fetch(url, {
        method: subEditId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoriaId: subCatId,
          nombre: subNombre,
          tipoImagenDefault: subTipoImg || null,
          orden: Number(subOrden),
          activa: subActiva,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubError(data.error ?? "No se pudo guardar la subcategoría.");
        return;
      }
      setModalSubAbierto(false);
      setAviso({
        tipo: "ok",
        texto: subEditId
          ? `Subcategoría "${subNombre.trim()}" actualizada.`
          : `Subcategoría "${subNombre.trim()}" creada.`,
      });
      router.refresh();
    } catch {
      setSubError("Error de conexión con el servidor.");
    } finally {
      setSubGuardando(false);
    }
  }

  // ==================== PRODUCTOS ====================
  function abrirCrearProducto() {
    setProdEditId(null);
    setProdCatId(categorias[0]?.id ?? "");
    setProdSubId("");
    setProdNombre("");
    setProdDesc("");
    setProdPrecio("");
    setProdImgUrl("");
    setProdOrden(String(productos.length));
    setProdDisponible(true);
    setProdError(null);
    setModalProdAbierto(true);
  }

  function abrirEditarProducto(prod: ProductoMenuItem) {
    setProdEditId(prod.id);
    setProdCatId(prod.categoriaId);
    setProdSubId(prod.subcategoriaId ?? "");
    setProdNombre(prod.nombre);
    setProdDesc(prod.descripcion ?? "");
    setProdPrecio(String(prod.precio));
    setProdImgUrl(prod.imagenUrl ?? "");
    setProdOrden(String(prod.orden));
    setProdDisponible(prod.disponible);
    setProdError(null);
    setModalProdAbierto(true);
  }

  async function handleArchivoProducto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setProdError(null);
    setProdSubiendoImg(true);
    const res = await subirImagen(file, "productos");
    setProdSubiendoImg(false);
    if (!res.ok) {
      setProdError(res.error);
      return;
    }
    setProdImgUrl(res.url);
  }

  async function handleGuardarProducto(e: React.FormEvent) {
    e.preventDefault();
    setProdError(null);
    setProdGuardando(true);
    try {
      const url = prodEditId
        ? `/api/panel/menu/productos/${prodEditId}`
        : "/api/panel/menu/productos";
      const res = await fetch(url, {
        method: prodEditId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoriaId: prodCatId,
          subcategoriaId: prodSubId || null,
          nombre: prodNombre,
          descripcion: prodDesc,
          precio: Number(prodPrecio),
          imagenUrl: prodImgUrl || null,
          disponible: prodDisponible,
          orden: Number(prodOrden),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProdError(data.error ?? "No se pudo guardar el producto.");
        return;
      }
      setModalProdAbierto(false);
      setAviso({
        tipo: "ok",
        texto: prodEditId
          ? `Producto "${prodNombre.trim()}" actualizado.`
          : `Producto "${prodNombre.trim()}" agregado al menú.`,
      });
      router.refresh();
    } catch {
      setProdError("Error de conexión con el servidor.");
    } finally {
      setProdGuardando(false);
    }
  }

  // ==================== PROMOCIONES ====================
  function abrirCrearPromocion() {
    setPromoEditId(null);
    setPromoTitulo("");
    setPromoDesc("");
    setPromoEtiqueta("");
    setPromoImgUrl("");
    setPromoDias([]);
    setPromoOrden(String(promociones.length));
    setPromoActiva(true);
    setPromoError(null);
    setModalPromoAbierto(true);
  }

  function abrirEditarPromocion(pr: PromocionMenuItem) {
    setPromoEditId(pr.id);
    setPromoTitulo(pr.titulo);
    setPromoDesc(pr.descripcion ?? "");
    setPromoEtiqueta(pr.etiquetaPrecio ?? "");
    setPromoImgUrl(pr.imagenUrl ?? "");
    setPromoDias(pr.diasSemana);
    setPromoOrden(String(pr.orden));
    setPromoActiva(pr.activa);
    setPromoError(null);
    setModalPromoAbierto(true);
  }

  function toggleDiaPromo(dia: string) {
    setPromoDias((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  }

  async function handleArchivoPromo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPromoError(null);
    setPromoSubiendoImg(true);
    const res = await subirImagen(file, "promociones");
    setPromoSubiendoImg(false);
    if (!res.ok) {
      setPromoError(res.error);
      return;
    }
    setPromoImgUrl(res.url);
  }

  async function handleGuardarPromocion(e: React.FormEvent) {
    e.preventDefault();
    setPromoError(null);
    setPromoGuardando(true);
    try {
      const url = promoEditId
        ? `/api/panel/menu/promociones/${promoEditId}`
        : "/api/panel/menu/promociones";
      const res = await fetch(url, {
        method: promoEditId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localId: local.id,
          titulo: promoTitulo,
          descripcion: promoDesc,
          etiquetaPrecio: promoEtiqueta,
          imagenUrl: promoImgUrl || null,
          diasSemana: promoDias,
          activa: promoActiva,
          orden: Number(promoOrden),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPromoError(data.error ?? "No se pudo guardar la promoción.");
        return;
      }
      setModalPromoAbierto(false);
      setAviso({
        tipo: "ok",
        texto: promoEditId
          ? `Promoción "${promoTitulo.trim()}" actualizada.`
          : `Promoción "${promoTitulo.trim()}" creada.`,
      });
      router.refresh();
    } catch {
      setPromoError("Error de conexión con el servidor.");
    } finally {
      setPromoGuardando(false);
    }
  }

  // ==================== ELIMINACIÓN SEGURA ====================
  async function confirmarEliminacion() {
    if (!deleteTarget) return;
    setEliminando(true);
    setAviso(null);

    const rutaMap: Record<ConfirmDeleteTarget["tipo"], string> = {
      categoria: `/api/panel/menu/categorias/${deleteTarget.id}`,
      subcategoria: `/api/panel/menu/subcategorias/${deleteTarget.id}`,
      producto: `/api/panel/menu/productos/${deleteTarget.id}`,
      promocion: `/api/panel/menu/promociones/${deleteTarget.id}`,
    };

    try {
      const res = await fetch(rutaMap[deleteTarget.tipo], {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAviso({
          tipo: "error",
          texto: data.error ?? "No se pudo eliminar el elemento.",
        });
        return;
      }
      setAviso({
        tipo: "ok",
        texto: `"${deleteTarget.nombre}" eliminado correctamente.`,
      });
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setAviso({ tipo: "error", texto: "Error de conexión al eliminar." });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Selector de local para SUPERADMIN */}
      {esSuperadmin && localesDisponibles.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#111113] px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-[#A1A1AA]">
            <Store className="h-4 w-4 shrink-0 text-[#FAFAFA]" strokeWidth={1.75} />
            <span>
              Editando menú de{" "}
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
                router.push(
                  `/panel/menu?local=${encodeURIComponent(e.target.value)}`
                )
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

      {/* Banner de retroalimentación */}
      {aviso && (
        <div
          role={aviso.tipo === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-[10px] border px-4 py-3 text-sm ${
            aviso.tipo === "ok"
              ? "border-[#4ADE80]/30 bg-[#0A2615] text-[#4ADE80]"
              : "border-[#EF4444]/40 bg-[#2A1215] text-[#FCA5A5]"
          }`}
        >
          <span>{aviso.texto}</span>
          <button
            type="button"
            onClick={() => setAviso(null)}
            aria-label="Cerrar aviso"
            className="cursor-pointer rounded p-1 opacity-80 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pestañas principales */}
      <div
        className="flex items-center gap-6 overflow-x-auto border-b border-[#27272A]"
        role="tablist"
        aria-label="Secciones de edición del menú"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "productos"}
          onClick={() => setTab("productos")}
          className={`relative flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "productos"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          <UtensilsCrossed className="h-3.5 w-3.5" />
          <span>Productos ({productos.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "categorias"}
          onClick={() => setTab("categorias")}
          className={`relative flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "categorias"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          <FolderTree className="h-3.5 w-3.5" />
          <span>Categorías y Subcategorías ({categorias.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "promociones"}
          onClick={() => setTab("promociones")}
          className={`relative flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "promociones"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          <span>Promociones ({promociones.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "tema"}
          onClick={() => setTab("tema")}
          className={`relative flex shrink-0 cursor-pointer items-center gap-2 border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "tema"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>Apariencia</span>
        </button>
      </div>

      {/* ==================== TAB 1: PRODUCTOS ==================== */}
      {tab === "productos" && (
        <section aria-label="Gestión de productos" className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex w-full items-center sm:max-w-xs">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  placeholder="Buscar producto…"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full rounded-[10px] border border-[#27272A] bg-[#111113] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </div>

              <select
                aria-label="Filtrar por categoría"
                value={filtroCatId}
                onChange={(e) => setFiltroCatId(e.target.value)}
                className="rounded-[10px] border border-[#27272A] bg-[#111113] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
              >
                <option value="ALL">Todas las categorías</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={categorias.length === 0}
              onClick={abrirCrearProducto}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] transition-colors duration-150 hover:bg-[#E4E4E7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Nuevo producto</span>
            </button>
          </div>

          {categorias.length === 0 && (
            <div className="rounded-xl border border-[#27272A] bg-[#111113] px-4 py-3 text-xs text-[#A1A1AA]">
              Crea primero al menos una categoría en la pestaña{" "}
              <strong className="text-[#FAFAFA]">
                Categorías y Subcategorías
              </strong>{" "}
              para poder registrar productos.
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
            {productosFiltrados.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#7C7C84]">
                No hay productos para mostrar.
              </div>
            ) : (
              <ul className="divide-y divide-[#27272A]">
                {productosFiltrados.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-[#18181B] sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {p.imagenUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.imagenUrl}
                          alt={p.nombre}
                          className="h-12 w-12 shrink-0 rounded-[10px] border border-[#27272A] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#09090B] text-[#7C7C84]">
                          <ImageIcon className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                      )}

                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-[15px] font-semibold text-[#FAFAFA]">
                          {p.nombre}
                        </span>
                        <span className="text-xs text-[#A1A1AA]">
                          {p.categoriaNombre}
                          {p.subcategoriaNombre
                            ? ` · ${p.subcategoriaNombre}`
                            : ""}
                        </span>
                        {p.descripcion && (
                          <span className="truncate text-xs text-[#7C7C84]">
                            {p.descripcion}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm text-[#FAFAFA] tabular-nums">
                          {formatearPrecio(p.precio)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            p.disponible
                              ? "bg-[#0A2615] text-[#4ADE80]"
                              : "bg-[#2A1215] text-[#FCA5A5]"
                          }`}
                        >
                          {p.disponible ? "Disponible" : "Agotado"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => abrirEditarProducto(p)}
                          aria-label={`Editar ${p.nombre}`}
                          className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              tipo: "producto",
                              id: p.id,
                              nombre: p.nombre,
                              advertencia:
                                "El producto desaparecerá permanentemente del menú.",
                            })
                          }
                          aria-label={`Eliminar ${p.nombre}`}
                          className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ==================== TAB 2: CATEGORÍAS Y SUBCATEGORÍAS ==================== */}
      {tab === "categorias" && (
        <section
          aria-label="Gestión de categorías y subcategorías"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={categorias.length === 0}
              onClick={() => abrirCrearSubcategoria()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#27272A] bg-[#111113] px-3.5 py-2 text-sm font-medium text-[#FAFAFA] hover:bg-[#18181B] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva subcategoría</span>
            </button>
            <button
              type="button"
              onClick={abrirCrearCategoria}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Nueva categoría</span>
            </button>
          </div>

          {categorias.length === 0 ? (
            <div className="rounded-2xl border border-[#27272A] bg-[#111113] px-6 py-12 text-center text-sm text-[#7C7C84]">
              Aún no hay categorías creadas. Crea la primera (ej. Comida,
              Bebidas, Postres).
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {categorias.map((cat) => (
                <div
                  key={cat.id}
                  className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]"
                >
                  <div className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] font-mono text-xs text-[#A1A1AA]">
                        #{cat.orden}
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#FAFAFA]">
                            {cat.nombre}
                          </span>
                          <span className="rounded-md border border-[#27272A] bg-[#18181B] px-2 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
                            Respaldo: {TIPO_IMAGEN_CORTO[cat.tipoImagenDefault]}
                          </span>
                          {!cat.activa && (
                            <span className="rounded-full bg-[#2A1215] px-2 py-0.5 text-[11px] text-[#FCA5A5]">
                              Oculta
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#7C7C84]">
                          {cat.totalProductos} producto(s) ·{" "}
                          {cat.subcategorias.length} subcategoría(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => abrirCrearSubcategoria(cat.id)}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#18181B] px-2.5 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A]"
                      >
                        + Subcategoría
                      </button>
                      <button
                        type="button"
                        onClick={() => abrirEditarCategoria(cat)}
                        aria-label={`Editar categoría ${cat.nombre}`}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            tipo: "categoria",
                            id: cat.id,
                            nombre: cat.nombre,
                            advertencia:
                              "Al eliminar esta categoría también se eliminarán sus subcategorías y productos asociados.",
                          })
                        }
                        aria-label={`Eliminar categoría ${cat.nombre}`}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {cat.subcategorias.length > 0 && (
                    <ul className="divide-y divide-[#27272A] border-t border-[#27272A] bg-[#09090B]/40">
                      {cat.subcategorias.map((sub) => (
                        <li
                          key={sub.id}
                          className="flex items-center justify-between gap-3 py-3 pr-4 pl-10 hover:bg-[#18181B]/70 sm:pl-14"
                        >
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-[#FAFAFA]">
                                {sub.nombre}
                              </span>
                              <span className="font-mono text-[11px] text-[#7C7C84]">
                                #{sub.orden}
                              </span>
                              {sub.tipoImagenDefault && (
                                <span className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
                                  {TIPO_IMAGEN_CORTO[sub.tipoImagenDefault]}
                                </span>
                              )}
                              {!sub.activa && (
                                <span className="rounded-full bg-[#2A1215] px-2 py-0.5 text-[11px] text-[#FCA5A5]">
                                  Oculta
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-[#7C7C84]">
                              {sub.totalProductos} producto(s)
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirEditarSubcategoria(sub)}
                              aria-label={`Editar subcategoría ${sub.nombre}`}
                              className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-1.5 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  tipo: "subcategoria",
                                  id: sub.id,
                                  nombre: sub.nombre,
                                  advertencia:
                                    "Los productos de esta subcategoría NO se borran: pasarán a mostrarse directo en su categoría padre.",
                                })
                              }
                              aria-label={`Eliminar subcategoría ${sub.nombre}`}
                              className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-1.5 text-[#A1A1AA] hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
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

      {/* ==================== TAB 3: PROMOCIONES ==================== */}
      {tab === "promociones" && (
        <section
          aria-label="Gestión de promociones"
          className="flex flex-col gap-4"
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={abrirCrearPromocion}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Nueva promoción</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
            {promociones.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#7C7C84]">
                No hay promociones creadas. Las promociones activas aparecen en
                el carrusel superior del menú público.
              </div>
            ) : (
              <ul className="divide-y divide-[#27272A]">
                {promociones.map((pr) => (
                  <li
                    key={pr.id}
                    className="flex flex-col justify-between gap-3 px-4 py-4 hover:bg-[#18181B] sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {pr.imagenUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={pr.imagenUrl}
                          alt={pr.titulo}
                          className="h-14 w-20 shrink-0 rounded-[10px] border border-[#27272A] object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#09090B] text-[#7C7C84]">
                          <Tag className="h-4 w-4" />
                        </div>
                      )}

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
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              pr.activa
                                ? "bg-[#0A2615] text-[#4ADE80]"
                                : "bg-[#2A1215] text-[#FCA5A5]"
                            }`}
                          >
                            {pr.activa ? "Activa" : "Pausada"}
                          </span>
                        </div>
                        {pr.descripcion && (
                          <p className="text-xs text-[#A1A1AA]">
                            {pr.descripcion}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1">
                          {pr.diasSemana.length === 0 ? (
                            <span className="text-[11px] text-[#7C7C84]">
                              Todos los días
                            </span>
                          ) : (
                            pr.diasSemana.map((d) => (
                              <span
                                key={d}
                                className="rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[11px] text-[#A1A1AA]"
                              >
                                {d}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => abrirEditarPromocion(pr)}
                        aria-label={`Editar promoción ${pr.titulo}`}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] hover:bg-[#27272A] hover:text-[#FAFAFA]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            tipo: "promocion",
                            id: pr.id,
                            nombre: pr.titulo,
                            advertencia:
                              "La promoción se eliminará del carrusel superior.",
                          })
                        }
                        aria-label={`Eliminar promoción ${pr.titulo}`}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ==================== TAB 4: APARIENCIA (TEMA BLANCO / OSCURO) ==================== */}
      {tab === "tema" && (
        <section
          aria-label="Apariencia del menú público"
          className="flex flex-col gap-4"
        >
          <div className="rounded-2xl border border-[#27272A] bg-[#111113] p-6">
            <h2 className="text-base font-semibold text-[#FAFAFA]">
              Tema visual del Menú Público NFC
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Define cómo verán la carta los clientes al acercar su teléfono al
              sticker NFC en la mesa.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Tarjeta Tema Oscuro */}
              <button
                type="button"
                disabled={guardandoTema}
                onClick={() => handleCambiarTema("OSCURO")}
                className={`flex cursor-pointer flex-col gap-4 rounded-2xl border p-5 text-left transition-colors duration-150 ${
                  local.temaMenu === "OSCURO"
                    ? "border-white bg-[#18181B]"
                    : "border-[#27272A] bg-[#09090B] hover:border-[#52525B]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Moon className="h-4 w-4 text-[#FAFAFA]" />
                    <span className="text-sm font-semibold text-[#FAFAFA]">
                      Tema Oscuro
                    </span>
                  </div>
                  {local.temaMenu === "OSCURO" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0A2615] px-2.5 py-0.5 text-xs font-medium text-[#4ADE80]">
                      <Check className="h-3 w-3" /> Activo
                    </span>
                  )}
                </div>

                {/* Mini preview oscura */}
                <div className="w-full rounded-xl border border-[#27272A] bg-[#09090B] p-3.5">
                  <div className="mb-2 h-2.5 w-24 rounded bg-[#FAFAFA]" />
                  <div className="mb-3 h-2 w-40 rounded bg-[#27272A]" />
                  <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#111113] p-2.5">
                    <div className="space-y-1.5">
                      <div className="h-2 w-24 rounded bg-[#E4E4E7]" />
                      <div className="h-1.5 w-16 rounded bg-[#52525B]" />
                    </div>
                    <div className="h-2.5 w-10 rounded bg-[#4ADE80]/80" />
                  </div>
                </div>

                <span className="text-xs text-[#A1A1AA]">
                  Ideal para bares, antros y restaurantes nocturnos con baja
                  iluminación.
                </span>
              </button>

              {/* Tarjeta Tema Blanco */}
              <button
                type="button"
                disabled={guardandoTema}
                onClick={() => handleCambiarTema("BLANCO")}
                className={`flex cursor-pointer flex-col gap-4 rounded-2xl border p-5 text-left transition-colors duration-150 ${
                  local.temaMenu === "BLANCO"
                    ? "border-white bg-[#18181B]"
                    : "border-[#27272A] bg-[#09090B] hover:border-[#52525B]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Sun className="h-4 w-4 text-[#FAFAFA]" />
                    <span className="text-sm font-semibold text-[#FAFAFA]">
                      Tema Blanco
                    </span>
                  </div>
                  {local.temaMenu === "BLANCO" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0A2615] px-2.5 py-0.5 text-xs font-medium text-[#4ADE80]">
                      <Check className="h-3 w-3" /> Activo
                    </span>
                  )}
                </div>

                {/* Mini preview clara */}
                <div className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                  <div className="mb-2 h-2.5 w-24 rounded bg-[#09090B]" />
                  <div className="mb-3 h-2 w-40 rounded bg-[#D4D4D8]" />
                  <div className="flex items-center justify-between rounded-lg border border-[#E4E4E7] bg-white p-2.5">
                    <div className="space-y-1.5">
                      <div className="h-2 w-24 rounded bg-[#18181B]" />
                      <div className="h-1.5 w-16 rounded bg-[#A1A1AA]" />
                    </div>
                    <div className="h-2.5 w-10 rounded bg-[#09090B]" />
                  </div>
                </div>

                <span className="text-xs text-[#A1A1AA]">
                  Ideal para cafeterías, terrazas y restaurantes diurnos con alta
                  luz natural.
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================== MODAL CATEGORÍA ==================== */}
      {modalCatAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#FAFAFA]">
                {catEditId ? "Editar categoría" : "Nueva categoría"}
              </h2>
              <button
                type="button"
                onClick={() => setModalCatAbierto(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form onSubmit={handleGuardarCategoria} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">Nombre</span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  placeholder="ej. Comida, Bebidas, Postres"
                  value={catNombre}
                  onChange={(e) => setCatNombre(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Imagen de respaldo automática (si un producto no tiene foto)
                </span>
                <select
                  value={catTipoImg}
                  onChange={(e) =>
                    setCatTipoImg(e.target.value as TipoImagenCategoria)
                  }
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                >
                  {TIPOS_IMAGEN.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Orden
                  </span>
                  <input
                    type="number"
                    required
                    value={catOrden}
                    onChange={(e) => setCatOrden(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  />
                </label>

                <label className="flex items-center gap-2 self-end pb-2 text-sm text-[#FAFAFA]">
                  <input
                    type="checkbox"
                    checked={catActiva}
                    onChange={(e) => setCatActiva(e.target.checked)}
                    className="h-4 w-4 rounded border-[#27272A] bg-[#09090B]"
                  />
                  <span>Visible en menú</span>
                </label>
              </div>

              {catError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{catError}</span>
                </div>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalCatAbierto(false)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={catGuardando}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {catGuardando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL SUBCATEGORÍA ==================== */}
      {modalSubAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#FAFAFA]">
                {subEditId ? "Editar subcategoría" : "Nueva subcategoría"}
              </h2>
              <button
                type="button"
                onClick={() => setModalSubAbierto(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form
              onSubmit={handleGuardarSubcategoria}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Categoría padre
                </span>
                <select
                  required
                  value={subCatId}
                  onChange={(e) => setSubCatId(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">Nombre</span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  placeholder="ej. Entradas, Hamburguesas, Litros, Whisky"
                  value={subNombre}
                  onChange={(e) => setSubNombre(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Imagen de respaldo (opcional)
                </span>
                <select
                  value={subTipoImg}
                  onChange={(e) =>
                    setSubTipoImg(e.target.value as "" | TipoImagenCategoria)
                  }
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                >
                  <option value="">Heredar de la categoría padre</option>
                  {TIPOS_IMAGEN.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Orden
                  </span>
                  <input
                    type="number"
                    required
                    value={subOrden}
                    onChange={(e) => setSubOrden(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  />
                </label>

                <label className="flex items-center gap-2 self-end pb-2 text-sm text-[#FAFAFA]">
                  <input
                    type="checkbox"
                    checked={subActiva}
                    onChange={(e) => setSubActiva(e.target.checked)}
                    className="h-4 w-4 rounded border-[#27272A] bg-[#09090B]"
                  />
                  <span>Visible en menú</span>
                </label>
              </div>

              {subError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{subError}</span>
                </div>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalSubAbierto(false)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={subGuardando}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {subGuardando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL PRODUCTO ==================== */}
      {modalProdAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#09090B]/80 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#FAFAFA]">
                {prodEditId ? "Editar producto" : "Nuevo producto"}
              </h2>
              <button
                type="button"
                onClick={() => setModalProdAbierto(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form
              onSubmit={handleGuardarProducto}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Nombre del producto
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="ej. Alitas BBQ (10 pzas)"
                  value={prodNombre}
                  onChange={(e) => setProdNombre(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Categoría
                  </span>
                  <select
                    required
                    value={prodCatId}
                    onChange={(e) => {
                      setProdCatId(e.target.value);
                      setProdSubId("");
                    }}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Subcategoría (opcional)
                  </span>
                  <select
                    value={prodSubId}
                    onChange={(e) => setProdSubId(e.target.value)}
                    disabled={subcategoriasDeProdCat.length === 0}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none disabled:opacity-50"
                  >
                    <option value="">Sin subcategoría</option>
                    {subcategoriasDeProdCat.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Precio (MXN)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="185.00"
                    value={prodPrecio}
                    onChange={(e) => setProdPrecio(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Orden
                  </span>
                  <input
                    type="number"
                    required
                    value={prodOrden}
                    onChange={(e) => setProdOrden(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Descripción (opcional)
                </span>
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder="Ingredientes, porción o notas breves…"
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              {/* Carga de foto a Supabase Storage */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Fotografía (opcional · máx. 4 MB JPG/PNG/WebP)
                </span>
                <div className="flex items-center gap-3 rounded-[10px] border border-[#27272A] bg-[#09090B] p-3">
                  {prodImgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prodImgUrl}
                      alt="Vista previa"
                      className="h-14 w-14 shrink-0 rounded-lg border border-[#27272A] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#111113] text-[#7C7C84]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A]">
                      {prodSubiendoImg ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {prodSubiendoImg
                          ? "Subiendo…"
                          : prodImgUrl
                            ? "Cambiar foto"
                            : "Subir foto"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={prodSubiendoImg}
                        onChange={handleArchivoProducto}
                        className="hidden"
                      />
                    </label>

                    {prodImgUrl && (
                      <button
                        type="button"
                        onClick={() => setProdImgUrl("")}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] px-2.5 py-1.5 text-xs text-[#FCA5A5] hover:bg-[#2A1215]"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#FAFAFA]">
                <input
                  type="checkbox"
                  checked={prodDisponible}
                  onChange={(e) => setProdDisponible(e.target.checked)}
                  className="h-4 w-4 rounded border-[#27272A] bg-[#09090B]"
                />
                <span>Disponible actualmente</span>
              </label>

              {prodError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{prodError}</span>
                </div>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalProdAbierto(false)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={prodGuardando || prodSubiendoImg}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {prodGuardando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar producto</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL PROMOCIÓN ==================== */}
      {modalPromoAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#09090B]/80 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#FAFAFA]">
                {promoEditId ? "Editar promoción" : "Nueva promoción"}
              </h2>
              <button
                type="button"
                onClick={() => setModalPromoAbierto(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form
              onSubmit={handleGuardarPromocion}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Título de la promoción
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="ej. Jueves de Alitas + Cerveza"
                  value={promoTitulo}
                  onChange={(e) => setPromoTitulo(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Etiqueta de precio (opcional)
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="ej. 2x1 · $199"
                    value={promoEtiqueta}
                    onChange={(e) => setPromoEtiqueta(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Orden
                  </span>
                  <input
                    type="number"
                    required
                    value={promoOrden}
                    onChange={(e) => setPromoOrden(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Descripción breve (opcional)
                </span>
                <textarea
                  rows={2}
                  maxLength={250}
                  placeholder="Condiciones, horario o detalles…"
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              {/* Días de la semana */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Días visibles (déjalos sin marcar para mostrar todos los días)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DIAS_SEMANA.map((dia) => {
                    const activo = promoDias.includes(dia.id);
                    return (
                      <button
                        key={dia.id}
                        type="button"
                        onClick={() => toggleDiaPromo(dia.id)}
                        className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                          activo
                            ? "border-white bg-white font-semibold text-[#09090B]"
                            : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                        }`}
                      >
                        {dia.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Imagen de banner */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Imagen del banner (opcional · máx. 4 MB)
                </span>
                <div className="flex items-center gap-3 rounded-[10px] border border-[#27272A] bg-[#09090B] p-3">
                  {promoImgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={promoImgUrl}
                      alt="Vista previa banner"
                      className="h-14 w-24 shrink-0 rounded-lg border border-[#27272A] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#111113] text-[#7C7C84]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A]">
                      {promoSubiendoImg ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {promoSubiendoImg
                          ? "Subiendo…"
                          : promoImgUrl
                            ? "Cambiar imagen"
                            : "Subir imagen"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={promoSubiendoImg}
                        onChange={handleArchivoPromo}
                        className="hidden"
                      />
                    </label>

                    {promoImgUrl && (
                      <button
                        type="button"
                        onClick={() => setPromoImgUrl("")}
                        className="cursor-pointer rounded-[10px] border border-[#27272A] px-2.5 py-1.5 text-xs text-[#FCA5A5] hover:bg-[#2A1215]"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#FAFAFA]">
                <input
                  type="checkbox"
                  checked={promoActiva}
                  onChange={(e) => setPromoActiva(e.target.checked)}
                  className="h-4 w-4 rounded border-[#27272A] bg-[#09090B]"
                />
                <span>Promoción activa</span>
              </label>

              {promoError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{promoError}</span>
                </div>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalPromoAbierto(false)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={promoGuardando || promoSubiendoImg}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {promoGuardando && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Guardar promoción</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL CONFIRMAR ELIMINACIÓN ==================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-[#FAFAFA]">
              ¿Eliminar &ldquo;{deleteTarget.nombre}&rdquo;?
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              {deleteTarget.advertencia}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={eliminando}
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminando}
                onClick={confirmarEliminacion}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#EF4444] px-4 py-2 text-sm font-semibold text-white hover:bg-[#DC2626] disabled:opacity-50"
              >
                {eliminando && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Eliminar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}