export interface PlantillaCatalogoItem {
  id: string;
  nombre: string;
  descripcion: string;
}

export const PLANTILLA_DEFAULT_ID = "bar-restaurante";

export const PLANTILLAS_CATALOGO: PlantillaCatalogoItem[] = [
  {
    id: "bar-restaurante",
    nombre: "Bar / Restaurante",
    descripcion:
      "Lista horizontal ágil con pestañas fijas y carrusel de promociones.",
  },
  {
    id: "cafeteria",
    nombre: "Cafetería / Editorial",
    descripcion: "Cuadrícula visual de 2 columnas con secciones editoriales.",
  },
];

export function obtenerNombrePlantilla(clave?: string | null): string {
  const normalizada = clave?.trim().toLowerCase() ?? "";
  const encontrada = PLANTILLAS_CATALOGO.find((p) => p.id === normalizada);
  if (encontrada) return encontrada.nombre;
  return normalizada ? `Personalizada (${normalizada})` : "Bar / Restaurante";
}