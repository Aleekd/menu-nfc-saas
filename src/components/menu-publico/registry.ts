import type { ComponentType } from "react";
import type { MenuPublicoProps } from "./types";
import { PlantillaBarRestaurante } from "./plantillas/PlantillaBarRestaurante";
import { PlantillaCafeteria } from "./plantillas/PlantillaCafeteria";

export type PlantillaMenuComponent = ComponentType<MenuPublicoProps>;

export interface PlantillaMenuConfig {
  id: string;
  nombre: string;
  descripcion: string;
  esPersonalizada?: boolean;
  component: PlantillaMenuComponent;
}

export const PLANTILLA_DEFAULT_ID = "bar-restaurante";

/**
 * Mapa único de plantillas registradas en la plataforma.
 * Para agregar un diseño personalizado de un cliente en el futuro:
 * 1. Crea su componente en ./plantillas/CustomNombreLocal.tsx
 * 2. Regístralo aquí con esPersonalizada: true
 * 3. Asígnale ese id desde /panel/admin (sin migrar la base de datos)
 */
export const PLANTILLAS_REGISTRY: Record<string, PlantillaMenuConfig> = {
  "bar-restaurante": {
    id: "bar-restaurante",
    nombre: "Bar / Restaurante",
    descripcion: "Lista horizontal ágil con pestañas fijas y carrusel de promociones.",
    component: PlantillaBarRestaurante,
  },
  cafeteria: {
    id: "cafeteria",
    nombre: "Cafetería / Editorial",
    descripcion: "Cuadrícula visual de 2 columnas con secciones editoriales.",
    component: PlantillaCafeteria,
  },
};

/**
 * Metadatos sin referencias a componentes (listo para selectores en /panel/admin).
 */
export const PLANTILLAS_CATALOGO = Object.values(PLANTILLAS_REGISTRY).map(
  ({ id, nombre, descripcion, esPersonalizada }) => ({
    id,
    nombre,
    descripcion,
    esPersonalizada: Boolean(esPersonalizada),
  })
);

/**
 * Devuelve la configuración y el componente de la plantilla solicitada.
 * Si la clave no existe en el registro, cae automáticamente en PLANTILLA_DEFAULT_ID.
 */
export function resolverPlantillaMenu(clave?: string | null): PlantillaMenuConfig {
  const normalizada = clave?.trim().toLowerCase() ?? "";
  return (
    PLANTILLAS_REGISTRY[normalizada] ??
    PLANTILLAS_REGISTRY[PLANTILLA_DEFAULT_ID]
  );
}