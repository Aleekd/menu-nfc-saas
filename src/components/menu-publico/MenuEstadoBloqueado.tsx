import { AlertCircle, Ban, Clock, Nfc } from "lucide-react";
import type { MotivoBloqueoMenu } from "@/lib/menu-publico";

interface MenuEstadoBloqueadoProps {
  motivo: MotivoBloqueoMenu;
  localNombre?: string;
}

const MENSAJES: Record<
  MotivoBloqueoMenu,
  {
    titulo: string;
    descripcion: string;
    etiqueta: string;
    icono: typeof Nfc;
  }
> = {
  NO_ENCONTRADO: {
    titulo: "Enlace no encontrado",
    descripcion:
      "Este código NFC no corresponde a ningún menú registrado. Verifica el enlace o solicita apoyo al personal.",
    etiqueta: "Código inválido",
    icono: AlertCircle,
  },
  EN_STOCK: {
    titulo: "Sticker aún no activado",
    descripcion:
      "Esta etiqueta NFC todavía no ha sido vinculada a un establecimiento.",
    etiqueta: "Pendiente de activación",
    icono: Nfc,
  },
  DESACTIVADO: {
    titulo: "Etiqueta desactivada",
    descripcion:
      "Este sticker NFC fue dado de baja. Por favor, prueba con otra etiqueta de la mesa o consulta al personal.",
    etiqueta: "Sticker inactivo",
    icono: Ban,
  },
  SUSPENDIDO: {
    titulo: "Menú temporalmente no disponible",
    descripcion:
      "Por el momento la carta digital de este establecimiento no está disponible. Solicita la carta directamente con el personal.",
    etiqueta: "Servicio pausado",
    icono: Clock,
  },
  QR_INACTIVO: {
    titulo: "Código QR no disponible",
    descripcion:
      "Este código QR fue desactivado o reemplazado. Solicita el código vigente directamente al personal.",
    etiqueta: "QR inactivo",
    icono: Ban,
  },
  
};

export function MenuEstadoBloqueado({
  motivo,
  localNombre,
}: MenuEstadoBloqueadoProps) {
  const info = MENSAJES[motivo];
  const Icono = info.icono;

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#09090B] px-5 py-10 text-[#FAFAFA] antialiased">
      <section className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-7 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
          <Icono className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>

        <span className="inline-flex items-center rounded-full border border-[#27272A] bg-[#09090B] px-3 py-1 font-mono text-[11px] font-medium text-[#A1A1AA]">
          {info.etiqueta}
        </span>

        {localNombre && (
          <p className="text-xs font-medium tracking-wide text-[#7C7C84] uppercase">
            {localNombre}
          </p>
        )}

        <h1 className="text-lg leading-6 font-semibold tracking-[-0.02em] text-[#FAFAFA] text-balance">
          {info.titulo}
        </h1>

        <p className="text-sm leading-relaxed text-[#A1A1AA] text-pretty">
          {info.descripcion}
        </p>

        <div className="mt-2 w-full border-t border-[#27272A] pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#7C7C84]">
            <Nfc className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            Menú Digital NFC
          </span>
        </div>
      </section>
    </main>
  );
}