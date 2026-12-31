"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Nfc,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { RolUsuario } from "@prisma/client";
import type { SessionUser } from "@/lib/auth";

interface PanelShellProps {
  session: SessionUser;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
  roles: RolUsuario[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/panel",
    label: "Dashboard",
    subtitle: "Resumen operativo y estado de tu cuenta",
    icon: LayoutDashboard,
    roles: ["GERENTE", "ADMINISTRADOR", "SUPERADMIN"],
  },
  {
    href: "/panel/menu",
    label: "Menú y Productos",
    subtitle: "Administra categorías, subcategorías, productos y promociones",
    icon: UtensilsCrossed,
    roles: ["ADMINISTRADOR", "SUPERADMIN"],
  },
  {
    href: "/panel/admin",
    label: "Superadministrador",
    subtitle: "Control global de locales, suscripciones y stickers NFC",
    icon: ShieldCheck,
    roles: ["SUPERADMIN"],
  },
];

function SidebarNav({
  itemsVisibles,
  pathname,
  esSuperadmin,
  onNavigate,
}: {
  itemsVisibles: NavItem[];
  pathname: string;
  esSuperadmin: boolean;
  onNavigate: () => void;
}) {
  const searchParams = useSearchParams();
  const localParam = esSuperadmin ? searchParams.get("local") : null;

  return (
    <nav className="flex flex-col gap-1 p-4" aria-label="Secciones del panel">
      {itemsVisibles.map((item) => {
        const Icono = item.icon;
        const activo =
          item.href === "/panel"
            ? pathname === "/panel"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        // Si SUPERADMIN está dentro de un negocio, conserva ?local= entre Dashboard y Menú
        const preservaLocal =
          Boolean(localParam) &&
          (item.href === "/panel" || item.href === "/panel/menu");
        const destino = preservaLocal
          ? `${item.href}?local=${encodeURIComponent(localParam as string)}`
          : item.href;

        return (
          <Link
            key={item.href}
            href={destino}
            onClick={onNavigate}
            aria-current={activo ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left text-[13px] leading-[18px] font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#52525B] ${
              activo
                ? "border-[#27272A] bg-[#18181B] text-[#FAFAFA]"
                : "border-transparent text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
            }`}
          >
            <Icono
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 ${activo ? "text-[#FAFAFA]" : ""}`}
              strokeWidth={1.75}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function BotonCambiarNegocio({ pathname }: { pathname: string }) {
  const searchParams = useSearchParams();
  const localParam = searchParams.get("local");

  if (!localParam || (pathname !== "/panel" && pathname !== "/panel/menu")) {
    return null;
  }

  return (
    <Link
      href={pathname}
      className="inline-flex shrink-0 items-center gap-2 rounded-[10px] border border-[#27272A] bg-[#111113] px-3 py-2 text-xs font-medium text-[#FAFAFA] transition-colors duration-150 hover:bg-[#18181B]"
    >
      <ArrowLeftRight className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
      <span>Cambiar negocio</span>
    </Link>
  );
}

export function PanelShell({ session, children }: PanelShellProps) {
  const pathname = usePathname();
  const [sidebarAbierto, setSidebarAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  const esSuperadmin = session.rol === "SUPERADMIN";

  // Filtrado progresivo por rol (RN-06)
  const itemsVisibles = NAV_ITEMS.filter((item) =>
    item.roles.includes(session.rol)
  );

  // Detecta la sección activa para el resaltado y el título del header
  const seccionActual =
    itemsVisibles.find((item) =>
      item.href === "/panel"
        ? pathname === "/panel"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? itemsVisibles[0];

  async function handleLogout() {
    setSaliendo(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
    } catch {
      setSaliendo(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-[#09090B] text-[#FAFAFA] antialiased selection:bg-white selection:text-[#09090B]">
      {/* Backdrop móvil */}
      {sidebarAbierto && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarAbierto(false)}
          className="fixed inset-0 z-30 bg-[#09090B]/80 lg:hidden"
        />
      )}

      {/* Menú lateral izquierdo (Sidebar) */}
      <aside
        id="sidebar"
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col justify-between border-r border-[#27272A] bg-[#111113] transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:translate-x-0 ${
          sidebarAbierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col">
          {/* Zona superior: Marca */}
          <div className="flex items-center justify-between gap-2 border-b border-[#27272A] px-4 py-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#09090B]">
                <Nfc aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[15px] leading-5 font-semibold tracking-[-0.15px] text-[#FAFAFA]">
                  Menú NFC
                </span>
                <span className="truncate text-xs leading-4 text-[#A1A1AA]">
                  {session.localNombre ?? "Administración Global"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSidebarAbierto(false)}
              aria-label="Cerrar menú lateral"
              className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#52525B] lg:hidden"
            >
              <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Zona central: Navegación progresiva por rol */}
          <Suspense fallback={<div className="p-4" />}>
            <SidebarNav
              itemsVisibles={itemsVisibles}
              pathname={pathname}
              esSuperadmin={esSuperadmin}
              onNavigate={() => setSidebarAbierto(false)}
            />
          </Suspense>
        </div>

        {/* Zona inferior fija al fondo: Perfil y salida */}
        <div className="flex flex-col gap-3 border-t border-[#27272A] p-4">
          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2.5">
            <span className="truncate font-mono text-xs leading-4 font-medium text-[#FAFAFA]">
              {session.username}
            </span>
            <span className="inline-flex shrink-0 items-center rounded-[6px] border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 font-mono text-[11px] leading-4 tracking-wide text-[#A1A1AA]">
              {session.rol}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={saliendo}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#27272A] bg-transparent px-3 py-2 text-[13px] leading-[18px] font-medium text-[#A1A1AA] transition-colors duration-150 hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#52525B] disabled:pointer-events-none disabled:opacity-50"
          >
            {saliendo ? (
              <>
                <Loader2
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin"
                  strokeWidth={1.75}
                />
                <span>Cerrando sesión…</span>
              </>
            ) : (
              <>
                <LogOut
                  aria-hidden="true"
                  className="h-4 w-4"
                  strokeWidth={1.75}
                />
                <span>Cerrar sesión</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Área principal a la derecha */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#09090B]">
        {/* Barra superior limpia */}
        <header className="border-b border-[#27272A] px-4 py-6 sm:px-8">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 sm:items-center">
            <div className="flex min-w-0 items-start gap-4 sm:items-center">
              <button
                type="button"
                onClick={() => setSidebarAbierto(true)}
                aria-label="Abrir menú lateral"
                aria-controls="sidebar"
                aria-expanded={sidebarAbierto}
                className="mt-0.5 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#FAFAFA] transition-colors duration-150 hover:bg-[#18181B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#52525B] sm:mt-0 lg:hidden"
              >
                <Menu
                  aria-hidden="true"
                  className="h-4 w-4"
                  strokeWidth={1.75}
                />
              </button>

              <div className="flex min-w-0 flex-col gap-1">
                <h1 className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-[#FAFAFA] text-balance">
                  {seccionActual.label}
                </h1>
                <p className="text-sm leading-5 text-[#A1A1AA] text-pretty">
                  {seccionActual.subtitle}
                </p>
              </div>
            </div>

            {esSuperadmin && (
              <Suspense fallback={null}>
                <BotonCambiarNegocio pathname={pathname} />
              </Suspense>
            )}
          </div>
        </header>

        {/* Contenido dinámico de cada ruta */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto flex max-w-5xl flex-col gap-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}