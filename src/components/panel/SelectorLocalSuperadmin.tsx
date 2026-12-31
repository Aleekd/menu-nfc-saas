"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Palette, Search, Store } from "lucide-react";
import type { EstadoSuscripcion } from "@prisma/client";
import { obtenerNombrePlantilla } from "@/lib/plantillas";

export interface LocalCardSuperadmin {
  id: string;
  nombre: string;
  slug: string;
  plantillaMenu: string;
  estadoEfectivo: EstadoSuscripcion;
  etiquetaTiempo: string;
}

interface SelectorLocalSuperadminProps {
  destino: "/panel" | "/panel/menu";
  titulo: string;
  descripcion: string;
  locales: LocalCardSuperadmin[];
}

const BADGE_ESTADO: Record<
  EstadoSuscripcion,
  { label: string; bg: string; dot: string }
> = {
  ACTIVA: {
    label: "ACTIVA",
    bg: "bg-[#0A2615] text-[#4ADE80]",
    dot: "bg-[#4ADE80]",
  },
  PERIODO_GRACIA: {
    label: "GRACIA",
    bg: "bg-[#2B1D0A] text-[#FBBF24]",
    dot: "bg-[#FBBF24]",
  },
  SUSPENDIDA: {
    label: "SUSPENDIDA",
    bg: "bg-[#2A1215] text-[#FCA5A5]",
    dot: "bg-[#FCA5A5]",
  },
};

export function SelectorLocalSuperadmin({
  destino,
  titulo,
  descripcion,
  locales,
}: SelectorLocalSuperadminProps) {
  const [busqueda, setBusqueda] = useState("");

  const localesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return locales;
    return locales.filter(
      (l) =>
        l.nombre.toLowerCase().includes(q) ||
        l.slug.toLowerCase().includes(q) ||
        l.plantillaMenu.toLowerCase().includes(q)
    );
  }, [locales, busqueda]);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
            <Store className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Modo Superadministrador</span>
          </div>
          <h2 className="text-lg font-semibold tracking-[-0.25px] text-[#FAFAFA]">
            {titulo}
          </h2>
          <p className="text-sm text-[#A1A1AA]">{descripcion}</p>
        </div>

        <div className="relative flex w-full items-center sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar negocio o slug…"
            aria-label="Buscar negocio"
            className="w-full rounded-[10px] border border-[#27272A] bg-[#09090B] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
          />
        </div>
      </div>

      {localesFiltrados.length === 0 ? (
        <div className="rounded-2xl border border-[#27272A] bg-[#111113] px-6 py-12 text-center text-sm text-[#7C7C84]">
          No encontramos ningún negocio que coincida con &ldquo;{busqueda.trim()}
          &rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {localesFiltrados.map((local) => {
            const badge = BADGE_ESTADO[local.estadoEfectivo];
            return (
              <Link
                key={local.id}
                href={`${destino}?local=${encodeURIComponent(local.slug)}`}
                className="group flex flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-5 transition-colors duration-150 hover:border-[#52525B] hover:bg-[#18181B]"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-semibold text-[#FAFAFA]">
                        {local.nombre}
                      </span>
                      <span className="font-mono text-xs text-[#7C7C84]">
                        {local.slug}
                      </span>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.bg}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                      />
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
                      <Palette className="h-3 w-3" />
                      {obtenerNombrePlantilla(local.plantillaMenu)}
                    </span>
                    <span className="text-[#7C7C84] tabular-nums">
                      {local.etiquetaTiempo}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#27272A] pt-3 text-xs font-medium text-[#FAFAFA]">
                  <span>
                    {destino === "/panel"
                      ? "Abrir Dashboard"
                      : "Editar Menú y Productos"}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#A1A1AA] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#FAFAFA]" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}