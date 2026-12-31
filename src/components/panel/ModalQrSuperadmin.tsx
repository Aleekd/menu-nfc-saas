"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Power,
  QrCode,
  RefreshCw,
  X,
} from "lucide-react";

interface ModalQrSuperadminProps {
  local: {
    id: string;
    nombre: string;
    slug: string;
    accesoQrActivo: boolean;
    codigoQr: string | null;
  };
  onClose: () => void;
  onSuccess: (mensaje: string) => void;
}

export function ModalQrSuperadmin({
  local,
  onClose,
  onSuccess,
}: ModalQrSuperadminProps) {
  const router = useRouter();
  const [cargando, setCargando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!local.codigoQr) {
      setQrDataUrl(null);
      setQrUrl("");
      return;
    }

    const url = `${window.location.origin}/q/${local.codigoQr}`;
    setQrUrl(url);

    let cancelado = false;
    QRCode.toDataURL(url, {
      width: 640,
      margin: 2,
      color: { dark: "#09090B", light: "#FFFFFF" },
    })
      .then((data) => {
        if (!cancelado) setQrDataUrl(data);
      })
      .catch(() => {
        if (!cancelado) setQrDataUrl(null);
      });

    return () => {
      cancelado = true;
    };
  }, [local.codigoQr]);

  async function ejecutarAccion(accion: "ACTIVAR" | "DESACTIVAR" | "REGENERAR") {
    if (
      accion === "REGENERAR" &&
      !window.confirm(
        `¿Regenerar el QR único de ${local.nombre}? El código QR anterior dejará de funcionar inmediatamente.`
      )
    ) {
      return;
    }

    setCargando(accion);
    setError(null);

    try {
      const res = await fetch(`/api/admin/locales/${local.id}/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "No se pudo actualizar el QR.");
        return;
      }

      const textos = {
        ACTIVAR: `QR único de ${local.nombre} activado (/q/${data.local.codigoQr}).`,
        DESACTIVAR: `QR único de ${local.nombre} desactivado.`,
        REGENERAR: `Nuevo QR generado para ${local.nombre} (/q/${data.local.codigoQr}). El anterior quedó revocado.`,
      };

      onSuccess(textos[accion]);
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor.");
    } finally {
      setCargando(null);
    }
  }

  async function handleCopiar() {
    if (!qrUrl) return;
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sin acción si falla el portapapeles
    }
  }

  function handleDescargar() {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `qr-menu-${local.slug}.png`;
    a.click();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/80 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl">
        <header className="mb-5 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#FAFAFA]">
              Código QR único — {local.nombre}
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Solo Superadministrador puede activar, pausar o regenerar el QR.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex flex-col gap-4">
          {/* Estado actual */}
          <div className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-4 py-3">
            <span className="text-xs text-[#A1A1AA]">Estado del acceso QR</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                local.accesoQrActivo
                  ? "bg-[#0A2615] text-[#4ADE80]"
                  : "bg-[#2A1215] text-[#FCA5A5]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  local.accesoQrActivo ? "bg-[#4ADE80]" : "bg-[#FCA5A5]"
                }`}
              />
              {local.accesoQrActivo ? "ACTIVO" : "INACTIVO"}
            </span>
          </div>

          {local.codigoQr ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-[#27272A] bg-[#09090B] p-4">
              <div className="rounded-lg bg-white p-2.5">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt={`QR de ${local.nombre}`}
                    className={`h-40 w-40 ${
                      !local.accesoQrActivo ? "opacity-40 grayscale" : ""
                    }`}
                  />
                ) : (
                  <div className="flex h-40 w-40 items-center justify-center text-xs text-[#71717A]">
                    Generando…
                  </div>
                )}
              </div>

              <span className="font-mono text-xs text-[#FAFAFA]">
                /q/{local.codigoQr}
              </span>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleDescargar}
                  disabled={!qrDataUrl}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Descargar PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopiar}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A]"
                >
                  {copiado ? (
                    <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiado ? "Copiado" : "Copiar URL"}</span>
                </button>
                <a
                  href={`/q/${local.codigoQr}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[10px] border border-[#27272A] bg-[#18181B] px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Abrir</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#27272A] bg-[#09090B] p-6 text-center">
              <QrCode className="h-7 w-7 text-[#52525B]" strokeWidth={1.5} />
              <p className="text-xs text-[#A1A1AA]">
                Este negocio aún no tiene un QR generado. Al activarlo se creará
                su código único.
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-[10px] border border-[#EF4444]/40 bg-[#2A1215] px-3 py-2 text-xs text-[#FCA5A5]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Controles exclusivos de Superadmin */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {local.accesoQrActivo ? (
              <button
                type="button"
                disabled={cargando !== null}
                onClick={() => ejecutarAccion("DESACTIVAR")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#27272A] bg-transparent px-3 py-2 text-xs font-medium text-[#FCA5A5] hover:border-[#EF4444] hover:bg-[#2A1215] disabled:opacity-50"
              >
                {cargando === "DESACTIVAR" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Power className="h-3.5 w-3.5" />
                )}
                <span>Desactivar QR</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={cargando !== null}
                onClick={() => ejecutarAccion("ACTIVAR")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
              >
                {cargando === "ACTIVAR" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Power className="h-3.5 w-3.5" />
                )}
                <span>
                  {local.codigoQr ? "Reactivar QR" : "Generar y activar QR"}
                </span>
              </button>
            )}

            {local.codigoQr && (
              <button
                type="button"
                disabled={cargando !== null}
                onClick={() => ejecutarAccion("REGENERAR")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A] disabled:opacity-50"
              >
                {cargando === "REGENERAR" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Regenerar (revoca anterior)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}