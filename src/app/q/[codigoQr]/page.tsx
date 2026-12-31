import type { Metadata } from "next";
import { cargarMenuPorQr } from "@/lib/menu-publico";
import { resolverPlantillaMenu } from "@/components/menu-publico/registry";
import { MenuEstadoBloqueado } from "@/components/menu-publico/MenuEstadoBloqueado";

export const instant = false;

interface MenuQrPageProps {
  params: Promise<{ codigoQr: string }>;
}

export async function generateMetadata({
  params,
}: MenuQrPageProps): Promise<Metadata> {
  const { codigoQr } = await params;
  const resultado = await cargarMenuPorQr(codigoQr);

  if (!resultado.ok) {
    return {
      title: "Menú Digital",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${resultado.local.nombre} — Menú Digital`,
    description: `Consulta el menú digital de ${resultado.local.nombre}.`,
  };
}

export default async function MenuQrPage({ params }: MenuQrPageProps) {
  const { codigoQr } = await params;
  const resultado = await cargarMenuPorQr(codigoQr);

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