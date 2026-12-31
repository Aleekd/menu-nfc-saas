import type { Metadata } from "next";
import { cargarMenuPorSticker } from "@/lib/menu-publico";
import { resolverPlantillaMenu } from "@/components/menu-publico/registry";
import { MenuEstadoBloqueado } from "@/components/menu-publico/MenuEstadoBloqueado";

export const instant = false;

interface MenuPublicoPageProps {
  params: Promise<{ codigoSlug: string }>;
}

export async function generateMetadata({
  params,
}: MenuPublicoPageProps): Promise<Metadata> {
  const { codigoSlug } = await params;
  const resultado = await cargarMenuPorSticker(codigoSlug);

  if (!resultado.ok) {
    return {
      title: "Menú Digital NFC",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${resultado.local.nombre} — Menú Digital`,
    description: `Consulta el menú digital de ${resultado.local.nombre}.`,
  };
}

export default async function MenuPublicoPage({
  params,
}: MenuPublicoPageProps) {
  const { codigoSlug } = await params;
  const resultado = await cargarMenuPorSticker(codigoSlug);

  if (!resultado.ok) {
    return (
      <MenuEstadoBloqueado
        motivo={resultado.motivo}
        localNombre={resultado.localNombre}
      />
    );
  }

  const { component: PlantillaActiva } = resolverPlantillaMenu(
    resultado.local.plantillaMenu
  );

  return (
    <PlantillaActiva
      local={resultado.local}
      promociones={resultado.promociones}
      categorias={resultado.categorias}
    />
  );
}