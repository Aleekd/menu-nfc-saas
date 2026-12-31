import type { TemaMenu, TipoImagenCategoria } from "@prisma/client";

export interface MenuPublicoLocal {
  id: string;
  slug: string;
  nombre: string;
  temaMenu: TemaMenu;
  plantillaMenu: string;
  instagramUrl: string | null;
  facebookUrl: string | null;
  googleMapsUrl: string | null;
}

export interface MenuPublicoPromocion {
  id: string;
  titulo: string;
  descripcion: string | null;
  etiquetaPrecio: string | null;
  imagenUrl: string | null;
  diasSemana: string[];
}

export interface MenuPublicoProducto {
  id: string;
  categoriaId: string;
  subcategoriaId: string | null;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
  imagenResuelta: string; // Foto propia o respaldo automático (/defaults/*.webp)
  disponible: boolean;
}

export interface MenuPublicoSubcategoria {
  id: string;
  categoriaId: string;
  nombre: string;
  tipoImagenDefault: TipoImagenCategoria | null;
  productos: MenuPublicoProducto[];
}

export interface MenuPublicoCategoria {
  id: string;
  nombre: string;
  tipoImagenDefault: TipoImagenCategoria;
  subcategorias: MenuPublicoSubcategoria[];
  productosDirectos: MenuPublicoProducto[]; // Productos sin subcategoría asignada
}

export interface MenuPublicoProps {
  local: MenuPublicoLocal;
  promociones: MenuPublicoPromocion[];
  categorias: MenuPublicoCategoria[];
}