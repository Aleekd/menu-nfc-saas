"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Nfc,
  Palette,
  Plus,
  QrCode,
  Search,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type {
  EstadoSticker,
  EstadoSuscripcion,
  RolUsuario,
  TipoAsignacionSticker,
} from "@prisma/client";
import {
  PLANTILLAS_CATALOGO,
  PLANTILLA_DEFAULT_ID,
  obtenerNombrePlantilla,
} from "@/lib/plantillas";
import { ModalQrSuperadmin } from "./ModalQrSuperadmin";

export interface UsuarioAdminItem {
  id: string;
  username: string;
  rol: RolUsuario;
  tokenVersion: number;
  activo: boolean;
}

export interface StickerLocalItem {
  id: string;
  codigoSlug: string;
  estado: EstadoSticker;
  tipoAsignacion: TipoAsignacionSticker | null;
}

export interface LocalAdminItem {
  id: string;
  nombre: string;
  slug: string;
  plantillaMenu: string;
  accesoQrActivo: boolean;
  codigoQr: string | null;
  estadoEfectivo: EstadoSuscripcion;
  etiquetaTiempo: string;
  fechaVencimientoIso: string;
  stickersContratados: number;
  repuestosGratuitosTotales: number;
  repuestosGratuitosUsados: number;
  usuarios: UsuarioAdminItem[];
  stickers: StickerLocalItem[];
}

export interface StickerAdminItem {
  id: string;
  codigoSlug: string;
  estado: EstadoSticker;
  tipoAsignacion: TipoAsignacionSticker | null;
  localId: string | null;
  localNombre: string | null;
  localSlug: string | null;
}

interface SuperadminConsoleProps {
  locales: LocalAdminItem[];
  stickers: StickerAdminItem[];
}

const BADGE_SUSCRIPCION: Record<
  EstadoSuscripcion,
  { label: string; bg: string; dot: string }
> = {
  ACTIVA: {
    label: "ACTIVA",
    bg: "bg-[#0A2615] text-[#4ADE80]",
    dot: "bg-[#4ADE80]",
  },
  PERIODO_GRACIA: {
    label: "PERIODO DE GRACIA",
    bg: "bg-[#2B1D0A] text-[#FBBF24]",
    dot: "bg-[#FBBF24]",
  },
  SUSPENDIDA: {
    label: "SUSPENDIDA",
    bg: "bg-[#2A1215] text-[#FCA5A5]",
    dot: "bg-[#FCA5A5]",
  },
};

const BADGE_STICKER: Record<
  EstadoSticker,
  { label: string; bg: string; dot: string }
> = {
  DISPONIBLE_STOCK: {
    label: "EN STOCK",
    bg: "bg-[#18181B] text-[#FAFAFA] border border-[#27272A]",
    dot: "bg-[#FAFAFA]",
  },
  ASIGNADO: {
    label: "ASIGNADO",
    bg: "bg-[#0A2615] text-[#4ADE80]",
    dot: "bg-[#4ADE80]",
  },
  DESACTIVADO: {
    label: "DESACTIVADO",
    bg: "bg-[#2A1215] text-[#FCA5A5]",
    dot: "bg-[#FCA5A5]",
  },
};

function generarSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function SuperadminConsole({
  locales,
  stickers,
}: SuperadminConsoleProps) {
  const router = useRouter();

  // Navegación y filtros
  const [tab, setTab] = useState<"locales" | "stickers">("locales");
  const [busquedaLocal, setBusquedaLocal] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"ALL" | EstadoSuscripcion>(
    "ALL",
  );
  const [busquedaSticker, setBusquedaSticker] = useState("");
  const [filtroSticker, setFiltroSticker] = useState<"ALL" | EstadoSticker>(
    "ALL",
  );

  // Feedback global y estados de carga por acción
  const [aviso, setAviso] = useState<{
    tipo: "ok" | "error";
    texto: string;
  } | null>(null);
  const [renovandoKey, setRenovandoKey] = useState<string | null>(null);
  const [desactivandoId, setDesactivandoId] = useState<string | null>(null);

  // Modal 1: Nuevo local
  const [modalNuevoLocal, setModalNuevoLocal] = useState(false);
  const [nlNombre, setNlNombre] = useState("");
  const [nlSlug, setNlSlug] = useState("");
  const [nlSlugManual, setNlSlugManual] = useState(false);
  const [nlPlantilla, setNlPlantilla] = useState(PLANTILLA_DEFAULT_ID);
  const [nlPlantillaCustom, setNlPlantillaCustom] = useState("");
  const [nlMeses, setNlMeses] = useState("1");
  const [nlStickers, setNlStickers] = useState("10");
  const [nlPassAdm, setNlPassAdm] = useState("");
  const [nlPassGer, setNlPassGer] = useState("");
  const [nlCargando, setNlCargando] = useState(false);
  const [nlError, setNlError] = useState<string | null>(null);

  // Modal 2: Restablecer credenciales
  const [localCredencialesId, setLocalCredencialesId] = useState<string | null>(
    null,
  );
  const [usuarioSelId, setUsuarioSelId] = useState("");
  const [credUsername, setCredUsername] = useState("");
  const [credPassword, setCredPassword] = useState("");
  const [credCargando, setCredCargando] = useState(false);
  const [credError, setCredError] = useState<string | null>(null);

  // Modal 3: Gestionar stickers de un local
  const [localStickersId, setLocalStickersId] = useState<string | null>(null);
  const [stickerSelId, setStickerSelId] = useState("");
  const [tipoAsignacion, setTipoAsignacion] =
    useState<TipoAsignacionSticker>("CONTRATADO");
  const [asigCargando, setAsigCargando] = useState(false);
  const [asigError, setAsigError] = useState<string | null>(null);

  // Modal 4: Generar lote / nuevo sticker en inventario
  const [modalNuevoSticker, setModalNuevoSticker] = useState(false);
  const [stModo, setStModo] = useState<"lote" | "manual">("lote");
  const [stCantidad, setStCantidad] = useState("10");
  const [stPrefijo, setStPrefijo] = useState("nfc");
  const [stCodigoManual, setStCodigoManual] = useState("");
  const [stCargando, setStCargando] = useState(false);
  const [stError, setStError] = useState<string | null>(null);

  // Modal 5: Asignar plantilla de menú a un local
  const [localPlantillaId, setLocalPlantillaId] = useState<string | null>(null);
  const [plSelect, setPlSelect] = useState(PLANTILLA_DEFAULT_ID);
  const [plCustom, setPlCustom] = useState("");
  const [plCargando, setPlCargando] = useState(false);
  const [plError, setPlError] = useState<string | null>(null);

  // Modal 6: Código QR único de un local
  const [localQrId, setLocalQrId] = useState<string | null>(null);

  // KPIs calculados en tiempo real
  const kpis = useMemo(() => {
    const localesActivos = locales.filter(
      (l) => l.estadoEfectivo === "ACTIVA",
    ).length;
    const localesGracia = locales.filter(
      (l) => l.estadoEfectivo === "PERIODO_GRACIA",
    ).length;
    const stickersStock = stickers.filter(
      (s) => s.estado === "DISPONIBLE_STOCK",
    ).length;
    const stickersAsignados = stickers.filter(
      (s) => s.estado === "ASIGNADO",
    ).length;
    return {
      totalLocales: locales.length,
      localesActivos,
      localesGracia,
      stickersStock,
      stickersAsignados,
    };
  }, [locales, stickers]);

  const stickersDisponibles = useMemo(
    () => stickers.filter((s) => s.estado === "DISPONIBLE_STOCK"),
    [stickers],
  );

  const localesFiltrados = useMemo(() => {
    const q = busquedaLocal.trim().toLowerCase();
    return locales.filter((local) => {
      const okEstado =
        filtroEstado === "ALL" || local.estadoEfectivo === filtroEstado;
      const okTexto =
        !q ||
        local.nombre.toLowerCase().includes(q) ||
        local.slug.toLowerCase().includes(q) ||
        local.plantillaMenu.toLowerCase().includes(q);
      return okEstado && okTexto;
    });
  }, [locales, busquedaLocal, filtroEstado]);

  const stickersFiltrados = useMemo(() => {
    const q = busquedaSticker.trim().toLowerCase();
    return stickers.filter((st) => {
      const okEstado = filtroSticker === "ALL" || st.estado === filtroSticker;
      const okTexto =
        !q ||
        st.codigoSlug.toLowerCase().includes(q) ||
        (st.localNombre?.toLowerCase().includes(q) ?? false) ||
        (st.localSlug?.toLowerCase().includes(q) ?? false);
      return okEstado && okTexto;
    });
  }, [stickers, busquedaSticker, filtroSticker]);

  const localCredenciales = useMemo(
    () => locales.find((l) => l.id === localCredencialesId) ?? null,
    [locales, localCredencialesId],
  );

  const localStickers = useMemo(
    () => locales.find((l) => l.id === localStickersId) ?? null,
    [locales, localStickersId],
  );

  const localPlantilla = useMemo(
    () => locales.find((l) => l.id === localPlantillaId) ?? null,
    [locales, localPlantillaId],
  );

  const localQr = useMemo(
    () => locales.find((l) => l.id === localQrId) ?? null,
    [locales, localQrId],
  );

  function mostrarAviso(tipo: "ok" | "error", texto: string) {
    setAviso({ tipo, texto });
  }

  // --- Acción: Renovar +1 mes / +12m ---
  async function handleRenovar(local: LocalAdminItem, meses: number) {
    const key = `${local.id}-${meses}`;
    setRenovandoKey(key);
    setAviso(null);
    try {
      const res = await fetch(`/api/admin/locales/${local.id}/suscripcion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meses }),
      });
      const data = await res.json();
      if (!res.ok) {
        mostrarAviso("error", data.error ?? "No se pudo renovar.");
        return;
      }
      mostrarAviso(
        "ok",
        `Suscripción de ${local.nombre} extendida (+${meses} ${meses === 1 ? "mes" : "meses"}).`,
      );
      router.refresh();
    } catch {
      mostrarAviso("error", "Error de conexión al renovar suscripción.");
    } finally {
      setRenovandoKey(null);
    }
  }

  // --- Acción: Crear nuevo local ---
  function abrirModalNuevoLocal() {
    setNlNombre("");
    setNlSlug("");
    setNlSlugManual(false);
    setNlPlantilla(PLANTILLA_DEFAULT_ID);
    setNlPlantillaCustom("");
    setNlMeses("1");
    setNlStickers("10");
    setNlPassAdm("");
    setNlPassGer("");
    setNlError(null);
    setModalNuevoLocal(true);
  }

  async function handleCrearLocal(e: React.FormEvent) {
    e.preventDefault();
    setNlError(null);
    setNlCargando(true);
    try {
      const plantillaFinal =
        nlPlantilla === "__custom__"
          ? nlPlantillaCustom.trim().toLowerCase()
          : nlPlantilla;

      const res = await fetch("/api/admin/locales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nlNombre,
          slug: nlSlug,
          plantillaMenu: plantillaFinal,
          mesesIniciales: Number(nlMeses),
          stickersContratados: Number(nlStickers),
          passwordAdmin: nlPassAdm,
          passwordGerente: nlPassGer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNlError(data.error ?? "No se pudo crear el local.");
        return;
      }
      setModalNuevoLocal(false);
      mostrarAviso(
        "ok",
        `Local "${nlNombre.trim()}" creado junto con ${nlSlug}-adm y ${nlSlug}-ger.`,
      );
      router.refresh();
    } catch {
      setNlError("Error de conexión con el servidor.");
    } finally {
      setNlCargando(false);
    }
  }

  // --- Acción: Asignar plantilla de menú ---
  function abrirModalPlantilla(local: LocalAdminItem) {
    setLocalPlantillaId(local.id);
    const esCatalogo = PLANTILLAS_CATALOGO.some(
      (p) => p.id === local.plantillaMenu,
    );
    if (esCatalogo) {
      setPlSelect(local.plantillaMenu);
      setPlCustom("");
    } else {
      setPlSelect("__custom__");
      setPlCustom(local.plantillaMenu);
    }
    setPlError(null);
  }

  async function handleGuardarPlantilla(e: React.FormEvent) {
    e.preventDefault();
    if (!localPlantilla) return;
    setPlError(null);
    setPlCargando(true);

    const claveFinal =
      plSelect === "__custom__" ? plCustom.trim().toLowerCase() : plSelect;

    try {
      const res = await fetch(
        `/api/admin/locales/${localPlantilla.id}/plantilla`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plantillaMenu: claveFinal }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setPlError(data.error ?? "No se pudo actualizar la plantilla.");
        return;
      }
      setLocalPlantillaId(null);
      mostrarAviso(
        "ok",
        `Plantilla de "${localPlantilla.nombre}" cambiada a ${obtenerNombrePlantilla(data.local.plantillaMenu)}.`,
      );
      router.refresh();
    } catch {
      setPlError("Error de conexión con el servidor.");
    } finally {
      setPlCargando(false);
    }
  }

  // --- Acción: Restablecer credenciales ---
  function abrirModalCredenciales(local: LocalAdminItem) {
    setLocalCredencialesId(local.id);
    const primero = local.usuarios[0];
    setUsuarioSelId(primero?.id ?? "");
    setCredUsername(primero?.username ?? "");
    setCredPassword("");
    setCredError(null);
  }

  async function handleGuardarCredenciales(e: React.FormEvent) {
    e.preventDefault();
    if (!usuarioSelId) return;
    setCredError(null);
    setCredCargando(true);
    try {
      const usuarioActual = localCredenciales?.usuarios.find(
        (u) => u.id === usuarioSelId,
      );
      const payload: { username?: string; password?: string } = {};
      if (
        credUsername.trim() &&
        credUsername.trim().toLowerCase() !== usuarioActual?.username
      ) {
        payload.username = credUsername.trim().toLowerCase();
      }
      if (credPassword) {
        payload.password = credPassword;
      }

      const res = await fetch(
        `/api/admin/usuarios/${usuarioSelId}/credenciales`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setCredError(data.error ?? "No se pudieron actualizar credenciales.");
        return;
      }
      setLocalCredencialesId(null);
      mostrarAviso(
        "ok",
        `Credenciales de "${data.usuario.username}" actualizadas. Sesiones previas revocadas (v${data.usuario.tokenVersion}).`,
      );
      router.refresh();
    } catch {
      setCredError("Error de conexión con el servidor.");
    } finally {
      setCredCargando(false);
    }
  }

  // --- Acción: Gestionar stickers del local ---
  function abrirModalStickersLocal(local: LocalAdminItem) {
    setLocalStickersId(local.id);
    setStickerSelId(stickersDisponibles[0]?.id ?? "");
    setTipoAsignacion("CONTRATADO");
    setAsigError(null);
  }

  async function handleAsignarSticker(e: React.FormEvent) {
    e.preventDefault();
    if (!localStickers || !stickerSelId) return;
    setAsigError(null);
    setAsigCargando(true);
    try {
      const res = await fetch(`/api/admin/stickers/${stickerSelId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "ASIGNAR",
          localId: localStickers.id,
          tipoAsignacion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAsigError(data.error ?? "No se pudo asignar el sticker.");
        return;
      }
      setStickerSelId("");
      mostrarAviso(
        "ok",
        `Sticker ${data.sticker.codigoSlug} asignado a ${localStickers.nombre} (${tipoAsignacion}).`,
      );
      router.refresh();
    } catch {
      setAsigError("Error de conexión con el servidor.");
    } finally {
      setAsigCargando(false);
    }
  }

  async function handleDesactivarSticker(stickerId: string, codigo: string) {
    setDesactivandoId(stickerId);
    setAviso(null);
    try {
      const res = await fetch(`/api/admin/stickers/${stickerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "DESACTIVAR" }),
      });
      const data = await res.json();
      if (!res.ok) {
        mostrarAviso("error", data.error ?? "No se pudo desactivar.");
        return;
      }
      mostrarAviso(
        "ok",
        `Sticker ${codigo} marcado como DESACTIVADO (conservado en historial).`,
      );
      router.refresh();
    } catch {
      mostrarAviso("error", "Error de conexión al desactivar sticker.");
    } finally {
      setDesactivandoId(null);
    }
  }

  // --- Acción: Alta de stock NFC ---
  async function handleCrearStickers(e: React.FormEvent) {
    e.preventDefault();
    setStError(null);
    setStCargando(true);
    try {
      const payload =
        stModo === "manual"
          ? { codigoSlug: stCodigoManual }
          : { cantidad: Number(stCantidad), prefijo: stPrefijo };

      const res = await fetch("/api/admin/stickers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStError(data.error ?? "No se pudieron crear stickers.");
        return;
      }
      setModalNuevoSticker(false);
      setStCodigoManual("");
      mostrarAviso(
        "ok",
        `${data.creados} sticker(s) agregado(s) al inventario en estado EN STOCK.`,
      );
      router.refresh();
    } catch {
      setStError("Error de conexión con el servidor.");
    } finally {
      setStCargando(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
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

      {/* Acciones rápidas superiores */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setStError(null);
            setModalNuevoSticker(true);
          }}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#27272A] bg-[#111113] px-4 py-2.5 text-sm font-medium text-[#FAFAFA] transition-colors duration-150 hover:bg-[#18181B]"
        >
          <Nfc className="h-4 w-4" strokeWidth={1.75} />
          <span>Agregar stock NFC</span>
        </button>

        <button
          type="button"
          onClick={abrirModalNuevoLocal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-white px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors duration-150 hover:bg-[#E4E4E7]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Nuevo local</span>
        </button>
      </div>

      {/* Fila de 4 tarjetas KPI compactas */}
      <section
        aria-label="Indicadores globales"
        className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <article className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#111113] p-5">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Locales activos
            </span>
            <Store
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-[#FAFAFA] tabular-nums">
              {kpis.localesActivos}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              {kpis.totalLocales} registrados en total
            </p>
          </div>
        </article>

        <article className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#111113] p-5">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              En periodo de gracia
            </span>
            <Clock
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-[#FAFAFA] tabular-nums">
              {kpis.localesGracia}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Requieren seguimiento de pago
            </p>
          </div>
        </article>

        <article className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#111113] p-5">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Stickers en stock
            </span>
            <Nfc
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-[#FAFAFA] tabular-nums">
              {kpis.stickersStock}
            </p>
            <p className="text-xs text-[#A1A1AA]">Listos para asignar</p>
          </div>
        </article>

        <article className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#111113] p-5">
          <header className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Stickers asignados
            </span>
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#7C7C84]"
              strokeWidth={1.75}
            />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-[#FAFAFA] tabular-nums">
              {kpis.stickersAsignados}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Activos en establecimientos
            </p>
          </div>
        </article>
      </section>

      {/* Selector de pestañas (Tabs) */}
      <div
        className="flex items-center gap-6 border-b border-[#27272A]"
        role="tablist"
        aria-label="Módulos de administración"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "locales"}
          onClick={() => setTab("locales")}
          className={`relative cursor-pointer border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "locales"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          Locales y Suscripciones
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "stickers"}
          onClick={() => setTab("stickers")}
          className={`relative cursor-pointer border-b-2 pb-3 text-[13px] font-medium transition-colors duration-150 ${
            tab === "stickers"
              ? "border-white text-[#FAFAFA]"
              : "border-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
          }`}
        >
          Inventario NFC ({stickers.length})
        </button>
      </div>

      {/* PESTAÑA 1: LOCALES Y SUSCRIPCIONES */}
      {tab === "locales" && (
        <section
          aria-label="Locales y Suscripciones"
          className="flex flex-col gap-4"
        >
          {/* Barra de herramientas */}
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="relative flex w-full items-center md:max-w-xs">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                aria-label="Buscar por nombre o slug"
                placeholder="Buscar por nombre, slug o plantilla…"
                value={busquedaLocal}
                onChange={(e) => setBusquedaLocal(e.target.value)}
                className="w-full rounded-[10px] border border-[#27272A] bg-[#111113] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] transition-colors duration-150 focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none"
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filtrar por estado"
            >
              {(
                [
                  { id: "ALL", label: "Todos" },
                  { id: "ACTIVA", label: "Activa" },
                  { id: "PERIODO_GRACIA", label: "Gracia" },
                  { id: "SUSPENDIDA", label: "Suspendida" },
                ] as const
              ).map((f) => {
                const activo = filtroEstado === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltroEstado(f.id)}
                    aria-pressed={activo}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                      activo
                        ? "bg-white text-[#09090B]"
                        : "border border-[#27272A] bg-[#111113] text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tabla de locales */}
          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#27272A]">
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Local y Plantilla
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Suscripción
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Stickers / Repuestos
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Cuentas
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-[#A1A1AA]">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {localesFiltrados.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-sm text-[#7C7C84]"
                      >
                        No se encontraron locales con ese filtro.
                      </td>
                    </tr>
                  ) : (
                    localesFiltrados.map((local) => {
                      const badge = BADGE_SUSCRIPCION[local.estadoEfectivo];
                      const asignadosActivos = local.stickers.filter(
                        (s) => s.estado === "ASIGNADO",
                      ).length;
                      const agotoGratis =
                        local.repuestosGratuitosUsados >=
                        local.repuestosGratuitosTotales;

                      return (
                        <tr
                          key={local.id}
                          className="transition-colors duration-150 hover:bg-[#18181B]"
                        >
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-[15px] leading-5 font-semibold text-[#FAFAFA]">
                                {local.nombre}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs text-[#A1A1AA]">
                                  {local.slug}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => abrirModalPlantilla(local)}
                                  title="Cambiar plantilla de menú"
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[11px] text-[#A1A1AA] transition-colors hover:border-[#52525B] hover:text-[#FAFAFA]"
                                >
                                  <Palette className="h-3 w-3" />
                                  <span>
                                    {obtenerNombrePlantilla(
                                      local.plantillaMenu,
                                    )}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.bg}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                                />
                                {badge.label}
                              </span>
                              <span className="text-xs text-[#A1A1AA] tabular-nums">
                                {local.etiquetaTiempo}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-middle">
                            <div className="flex flex-col gap-0.5 text-sm text-[#A1A1AA] tabular-nums">
                              <span>
                                {asignadosActivos}/{local.stickersContratados}{" "}
                                asignados
                              </span>
                              <span className="text-xs text-[#7C7C84]">
                                {local.repuestosGratuitosUsados}/
                                {local.repuestosGratuitosTotales} repuestos
                                gratis {agotoGratis ? "(extra)" : ""}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              {local.usuarios.map((u) => (
                                <span
                                  key={u.id}
                                  className="inline-flex items-center rounded-md border border-[#27272A] bg-[#18181B] px-2 py-0.5 font-mono text-xs text-[#A1A1AA]"
                                >
                                  {u.username}
                                </span>
                              ))}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Link
                                href={`/panel?local=${encodeURIComponent(local.slug)}`}
                                title="Abrir Dashboard del local"
                                aria-label={`Abrir Dashboard de ${local.nombre}`}
                                className="inline-flex items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA]"
                              >
                                <LayoutDashboard
                                  className="h-4 w-4"
                                  strokeWidth={1.75}
                                />
                              </Link>
                              <Link
                                href={`/panel/menu?local=${encodeURIComponent(local.slug)}`}
                                title="Editar Menú y Productos del local"
                                aria-label={`Editar menú de ${local.nombre}`}
                                className="inline-flex items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA]"
                              >
                                <UtensilsCrossed
                                  className="h-4 w-4"
                                  strokeWidth={1.75}
                                />
                              </Link>
                              <button
                                type="button"
                                disabled={renovandoKey === `${local.id}-1`}
                                onClick={() => handleRenovar(local, 1)}
                                className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#18181B] px-2.5 py-1.5 text-[13px] font-medium text-[#FAFAFA] transition-colors duration-150 hover:bg-[#27272A] disabled:opacity-50"
                              >
                                {renovandoKey === `${local.id}-1`
                                  ? "…"
                                  : "+1 mes"}
                              </button>
                              <button
                                type="button"
                                disabled={renovandoKey === `${local.id}-12`}
                                onClick={() => handleRenovar(local, 12)}
                                className="cursor-pointer rounded-[10px] border border-[#27272A] bg-[#18181B] px-2.5 py-1.5 text-[13px] font-medium text-[#FAFAFA] transition-colors duration-150 hover:bg-[#27272A] disabled:opacity-50"
                              >
                                {renovandoKey === `${local.id}-12`
                                  ? "…"
                                  : "+12m"}
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirModalPlantilla(local)}
                                title="Asignar plantilla de menú"
                                aria-label={`Asignar plantilla de ${local.nombre}`}
                                className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA]"
                              >
                                <Palette
                                  className="h-4 w-4"
                                  strokeWidth={1.75}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirModalCredenciales(local)}
                                title="Restablecer clave"
                                aria-label={`Restablecer clave de ${local.nombre}`}
                                className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA]"
                              >
                                <KeyRound
                                  className="h-4 w-4"
                                  strokeWidth={1.75}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirModalStickersLocal(local)}
                                title="Gestionar stickers"
                                aria-label={`Gestionar stickers de ${local.nombre}`}
                                className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#27272A] bg-[#111113] p-2 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA]"
                              >
                                <Nfc className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setLocalQrId(local.id)}
                                title="Gestionar código QR único"
                                aria-label={`Gestionar QR único de ${local.nombre}`}
                                className={`inline-flex cursor-pointer items-center justify-center rounded-[10px] border p-2 transition-colors duration-150 ${
                                  local.accesoQrActivo
                                    ? "border-[#4ADE80]/40 bg-[#0A2615] text-[#4ADE80] hover:bg-[#0F351E]"
                                    : "border-[#27272A] bg-[#111113] text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                                }`}
                              >
                                <QrCode
                                  className="h-4 w-4"
                                  strokeWidth={1.75}
                                />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* PESTAÑA 2: INVENTARIO NFC */}
      {tab === "stickers" && (
        <section aria-label="Inventario NFC" className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="relative flex w-full items-center md:max-w-xs">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#A1A1AA]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                aria-label="Buscar sticker o local"
                placeholder="Buscar código o local…"
                value={busquedaSticker}
                onChange={(e) => setBusquedaSticker(e.target.value)}
                className="w-full rounded-[10px] border border-[#27272A] bg-[#111113] py-2 pr-3 pl-9 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "Todos" },
                  { id: "DISPONIBLE_STOCK", label: "En stock" },
                  { id: "ASIGNADO", label: "Asignados" },
                  { id: "DESACTIVADO", label: "Desactivados" },
                ] as const
              ).map((f) => {
                const activo = filtroSticker === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltroSticker(f.id)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                      activo
                        ? "bg-white text-[#09090B]"
                        : "border border-[#27272A] bg-[#111113] text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#27272A] bg-[#111113]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#27272A]">
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Código / URL NFC
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Local asignado
                    </th>
                    <th className="px-4 py-3 text-xs font-medium text-[#A1A1AA]">
                      Tipo
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-[#A1A1AA]">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {stickersFiltrados.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-sm text-[#7C7C84]"
                      >
                        No hay stickers con ese filtro.
                      </td>
                    </tr>
                  ) : (
                    stickersFiltrados.map((st) => {
                      const badge = BADGE_STICKER[st.estado];
                      return (
                        <tr
                          key={st.id}
                          className="transition-colors duration-150 hover:bg-[#18181B]"
                        >
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-mono text-sm font-medium text-[#FAFAFA]">
                                {st.codigoSlug}
                              </span>
                              <span className="font-mono text-xs text-[#7C7C84]">
                                /t/{st.codigoSlug}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.bg}`}
                            >
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                              />
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap text-sm text-[#A1A1AA]">
                            {st.localNombre ? (
                              <span>{st.localNombre}</span>
                            ) : (
                              <span className="text-[#7C7C84]">
                                Sin asignar
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            {st.tipoAsignacion ? (
                              <span className="inline-flex rounded-md border border-[#27272A] bg-[#18181B] px-2 py-0.5 font-mono text-xs text-[#A1A1AA]">
                                {st.tipoAsignacion}
                              </span>
                            ) : (
                              <span className="text-xs text-[#7C7C84]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                            {st.estado !== "DESACTIVADO" && (
                              <button
                                type="button"
                                disabled={desactivandoId === st.id}
                                onClick={() =>
                                  handleDesactivarSticker(st.id, st.codigoSlug)
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#27272A] bg-transparent px-2.5 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors duration-150 hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5] disabled:opacity-50"
                              >
                                <Ban className="h-3.5 w-3.5" />
                                <span>
                                  {desactivandoId === st.id
                                    ? "…"
                                    : "Desactivar"}
                                </span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ==================== MODAL 1: NUEVO LOCAL ==================== */}
      {modalNuevoLocal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#09090B]/80 p-4">
          <div className="my-auto w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#FAFAFA]">
                  Registrar nuevo local
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  Genera el local y sus cuentas automáticas -adm y -ger.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNuevoLocal(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form onSubmit={handleCrearLocal} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Nombre del bar / restaurante / cafetería
                </span>
                <input
                  type="text"
                  required
                  placeholder="ej. Café Bruma"
                  value={nlNombre}
                  onChange={(e) => {
                    setNlNombre(e.target.value);
                    if (!nlSlugManual) setNlSlug(generarSlug(e.target.value));
                  }}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Slug único (prefijo de usuarios)
                </span>
                <input
                  type="text"
                  required
                  placeholder="ej. cafe-bruma"
                  value={nlSlug}
                  onChange={(e) => {
                    setNlSlugManual(true);
                    setNlSlug(e.target.value.toLowerCase());
                  }}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
                {nlSlug && (
                  <span className="font-mono text-[11px] text-[#7C7C84]">
                    Se crearán: {nlSlug}-adm y {nlSlug}-ger
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Plantilla de menú público
                </span>
                <select
                  value={nlPlantilla}
                  onChange={(e) => setNlPlantilla(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                >
                  {PLANTILLAS_CATALOGO.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({p.id})
                    </option>
                  ))}
                  <option value="__custom__">
                    Diseño personalizado (clave manual)…
                  </option>
                </select>
              </label>

              {nlPlantilla === "__custom__" && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Clave de diseño personalizado
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="ej. custom-terraza-norte"
                    value={nlPlantillaCustom}
                    onChange={(e) =>
                      setNlPlantillaCustom(e.target.value.toLowerCase())
                    }
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Meses iniciales
                  </span>
                  <select
                    value={nlMeses}
                    onChange={(e) => setNlMeses(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  >
                    <option value="1">1 mes</option>
                    <option value="3">3 meses</option>
                    <option value="6">6 meses</option>
                    <option value="12">12 meses (1 año)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Stickers contratados
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    required
                    value={nlStickers}
                    onChange={(e) => setNlStickers(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Clave Dueño (-adm)
                  </span>
                  <input
                    type="text"
                    required
                    minLength={6}
                    placeholder="Mín. 6 caracteres"
                    value={nlPassAdm}
                    onChange={(e) => setNlPassAdm(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Clave Gerente (-ger)
                  </span>
                  <input
                    type="text"
                    required
                    minLength={6}
                    placeholder="Mín. 6 caracteres"
                    value={nlPassGer}
                    onChange={(e) => setNlPassGer(e.target.value)}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              </div>

              {nlError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{nlError}</span>
                </div>
              )}

              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalNuevoLocal(false)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={nlCargando}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {nlCargando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Crear local</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: RESTABLECER CREDENCIALES ==================== */}
      {localCredenciales && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#FAFAFA]">
                  Restablecer credenciales
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  {localCredenciales.nombre} · Revoca sesiones activas al
                  guardar (RN-08).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLocalCredencialesId(null)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form
              onSubmit={handleGuardarCredenciales}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Cuenta del local
                </span>
                <select
                  value={usuarioSelId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setUsuarioSelId(id);
                    const found = localCredenciales.usuarios.find(
                      (u) => u.id === id,
                    );
                    setCredUsername(found?.username ?? "");
                  }}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                >
                  {localCredenciales.usuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username} ({u.rol} · v{u.tokenVersion})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Usuario (opcional modificar)
                </span>
                <input
                  type="text"
                  value={credUsername}
                  onChange={(e) =>
                    setCredUsername(e.target.value.toLowerCase())
                  }
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#FAFAFA]">
                  Nueva contraseña
                </span>
                <input
                  type="text"
                  placeholder="Dejar vacío si solo cambias username"
                  value={credPassword}
                  onChange={(e) => setCredPassword(e.target.value)}
                  className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                />
              </label>

              {credError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{credError}</span>
                </div>
              )}

              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLocalCredencialesId(null)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={credCargando}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {credCargando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar y revocar sesiones</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: STICKERS DEL LOCAL ==================== */}
      {localStickers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#FAFAFA]">
                  Stickers NFC — {localStickers.nombre}
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  Contratados: {localStickers.stickersContratados} · Repuestos
                  gratis usados: {localStickers.repuestosGratuitosUsados}/
                  {localStickers.repuestosGratuitosTotales}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLocalStickersId(null)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Asignar sticker desde stock */}
            <form
              onSubmit={handleAsignarSticker}
              className="mb-5 flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#09090B] p-4"
            >
              <span className="text-xs font-medium text-[#FAFAFA]">
                Asignar sticker desde stock ({stickersDisponibles.length}{" "}
                disponibles)
              </span>

              {stickersDisponibles.length === 0 ? (
                <p className="text-xs text-[#7C7C84]">
                  No tienes stickers en stock. Usa el botón &ldquo;Agregar stock
                  NFC&rdquo; primero.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={stickerSelId}
                      onChange={(e) => setStickerSelId(e.target.value)}
                      required
                      className="rounded-[10px] border border-[#27272A] bg-[#111113] px-3 py-2 font-mono text-xs text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                    >
                      <option value="">Selecciona código…</option>
                      {stickersDisponibles.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.codigoSlug}
                        </option>
                      ))}
                    </select>

                    <select
                      value={tipoAsignacion}
                      onChange={(e) =>
                        setTipoAsignacion(
                          e.target.value as TipoAsignacionSticker,
                        )
                      }
                      className="rounded-[10px] border border-[#27272A] bg-[#111113] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                    >
                      <option value="CONTRATADO">Contratado</option>
                      <option
                        value="REPUESTO_GRATIS"
                        disabled={
                          localStickers.repuestosGratuitosUsados >=
                          localStickers.repuestosGratuitosTotales
                        }
                      >
                        Repuesto gratis (
                        {localStickers.repuestosGratuitosTotales -
                          localStickers.repuestosGratuitosUsados}{" "}
                        restantes)
                      </option>
                      <option value="REPUESTO_EXTRA">
                        Repuesto extra (con cargo)
                      </option>
                    </select>
                  </div>

                  {asigError && (
                    <p className="text-xs text-[#FCA5A5]">{asigError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={asigCargando || !stickerSelId}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-white px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                  >
                    {asigCargando && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Asignar a {localStickers.nombre}</span>
                  </button>
                </>
              )}
            </form>

            {/* Lista de stickers actuales del local */}
            <div className="flex max-h-60 flex-col gap-2 overflow-y-auto">
              <span className="text-xs font-medium text-[#A1A1AA]">
                Stickers vinculados ({localStickers.stickers.length})
              </span>
              {localStickers.stickers.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#7C7C84]">
                  Este local aún no tiene stickers vinculados.
                </p>
              ) : (
                localStickers.stickers.map((st) => {
                  const badge = BADGE_STICKER[st.estado];
                  return (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2"
                    >
                      <div className="flex flex-col">
                        <span className="font-mono text-xs font-medium text-[#FAFAFA]">
                          {st.codigoSlug}
                        </span>
                        <span className="text-[11px] text-[#7C7C84]">
                          {st.tipoAsignacion ?? "—"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.bg}`}
                        >
                          {badge.label}
                        </span>
                        {st.estado !== "DESACTIVADO" && (
                          <button
                            type="button"
                            disabled={desactivandoId === st.id}
                            onClick={() =>
                              handleDesactivarSticker(st.id, st.codigoSlug)
                            }
                            className="cursor-pointer rounded-md border border-[#27272A] px-2 py-1 text-[11px] text-[#A1A1AA] hover:border-[#EF4444] hover:bg-[#2A1215] hover:text-[#FCA5A5]"
                          >
                            Desactivar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL 4: AGREGAR STOCK NFC ==================== */}
      {modalNuevoSticker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#FAFAFA]">
                  Agregar stock de stickers NFC
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  Genera códigos genéricos sin numeración de mesas (RN-04).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNuevoSticker(false)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="mb-4 grid grid-cols-2 gap-2 rounded-[10px] border border-[#27272A] bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => setStModo("lote")}
                className={`cursor-pointer rounded-md py-1.5 text-xs font-medium ${
                  stModo === "lote"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA]"
                }`}
              >
                Lote automático
              </button>
              <button
                type="button"
                onClick={() => setStModo("manual")}
                className={`cursor-pointer rounded-md py-1.5 text-xs font-medium ${
                  stModo === "manual"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#A1A1AA]"
                }`}
              >
                Código manual
              </button>
            </div>

            <form
              onSubmit={handleCrearStickers}
              className="flex flex-col gap-4"
            >
              {stModo === "lote" ? (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-[#FAFAFA]">
                      Cantidad (1–50)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={stCantidad}
                      onChange={(e) => setStCantidad(e.target.value)}
                      className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-[#FAFAFA]">
                      Prefijo
                    </span>
                    <input
                      type="text"
                      required
                      value={stPrefijo}
                      onChange={(e) =>
                        setStPrefijo(e.target.value.toLowerCase())
                      }
                      className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] focus:border-[#52525B] focus:outline-none"
                    />
                  </label>
                </div>
              ) : (
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Código slug único
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="ej. nfc-demo-01"
                    value={stCodigoManual}
                    onChange={(e) =>
                      setStCodigoManual(e.target.value.toLowerCase())
                    }
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              )}

              {stError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{stError}</span>
                </div>
              )}

              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalNuevoSticker(false)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={stCargando}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {stCargando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar en stock</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 5: ASIGNAR PLANTILLA DE MENÚ ==================== */}
      {localPlantilla && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
            <header className="mb-5 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#FAFAFA]">
                  Plantilla de menú público
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  {localPlantilla.nombre} · Control exclusivo de
                  Superadministrador.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLocalPlantillaId(null)}
                className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <form
              onSubmit={handleGuardarPlantilla}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-2">
                {PLANTILLAS_CATALOGO.map((p) => {
                  const seleccionada = plSelect === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlSelect(p.id)}
                      className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                        seleccionada
                          ? "border-white bg-[#18181B]"
                          : "border-[#27272A] bg-[#09090B] hover:border-[#52525B]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#FAFAFA]">
                          {p.nombre}
                        </span>
                        <span className="font-mono text-[11px] text-[#7C7C84]">
                          {p.id}
                        </span>
                      </div>
                      <span className="text-xs text-[#A1A1AA]">
                        {p.descripcion}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setPlSelect("__custom__")}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                    plSelect === "__custom__"
                      ? "border-white bg-[#18181B]"
                      : "border-[#27272A] bg-[#09090B] hover:border-[#52525B]"
                  }`}
                >
                  <span className="text-sm font-semibold text-[#FAFAFA]">
                    Diseño personalizado (clave manual)
                  </span>
                  <span className="text-xs text-[#A1A1AA]">
                    Asigna un componente exclusivo registrado en registry.ts sin
                    migrar la base de datos.
                  </span>
                </button>
              </div>

              {plSelect === "__custom__" && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#FAFAFA]">
                    Clave de plantilla personalizada
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="ej. custom-terraza-norte"
                    value={plCustom}
                    onChange={(e) => setPlCustom(e.target.value.toLowerCase())}
                    className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
                  />
                </label>
              )}

              {plError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{plError}</span>
                </div>
              )}

              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLocalPlantillaId(null)}
                  className="cursor-pointer rounded-[10px] border border-[#27272A] px-4 py-2 text-sm text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={plCargando}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {plCargando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Guardar plantilla</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 6: CÓDIGO QR ÚNICO ==================== */}
      {localQr && (
        <ModalQrSuperadmin
          local={localQr}
          onClose={() => setLocalQrId(null)}
          onSuccess={(texto) => mostrarAviso("ok", texto)}
        />
      )}
    </div>
  );
}