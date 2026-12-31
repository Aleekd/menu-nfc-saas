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
  MapPin,
  QrCode,
  Save,
  Share2,
} from "lucide-react";

interface RedesYQrLocalCardProps {
  localId: string;
  localNombre: string;
  localSlug: string;
  instagramUrlInicial: string | null;
  facebookUrlInicial: string | null;
  googleMapsUrlInicial: string | null;
  accesoQrActivo: boolean;
  codigoQr: string | null;
}

export function RedesYQrLocalCard({
  localId,
  localNombre,
  localSlug,
  instagramUrlInicial,
  facebookUrlInicial,
  googleMapsUrlInicial,
  accesoQrActivo,
  codigoQr,
}: RedesYQrLocalCardProps) {
  const router = useRouter();

  const [instagramUrl, setInstagramUrl] = useState(instagramUrlInicial ?? "");
  const [facebookUrl, setFacebookUrl] = useState(facebookUrlInicial ?? "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    googleMapsUrlInicial ?? ""
  );
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{
    tipo: "ok" | "error";
    texto: string;
  } | null>(null);

  const [qrUrlCompleta, setQrUrlCompleta] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!accesoQrActivo || !codigoQr) {
      setQrUrlCompleta("");
      setQrDataUrl(null);
      return;
    }

    const url = `${window.location.origin}/q/${codigoQr}`;
    setQrUrlCompleta(url);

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
  }, [accesoQrActivo, codigoQr]);

  async function handleGuardarRedes(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);

    try {
      const res = await fetch("/api/panel/menu/redes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localId,
          instagramUrl: instagramUrl.trim() || null,
          facebookUrl: facebookUrl.trim() || null,
          googleMapsUrl: googleMapsUrl.trim() || null,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMensaje({
          tipo: "error",
          texto: data.error ?? "No se pudieron guardar las redes sociales.",
        });
        return;
      }

      setInstagramUrl(data.local.instagramUrl ?? "");
      setFacebookUrl(data.local.facebookUrl ?? "");
      setGoogleMapsUrl(data.local.googleMapsUrl ?? "");
      setMensaje({
        tipo: "ok",
        texto: "Redes sociales actualizadas en el menú público.",
      });
      router.refresh();
    } catch {
      setMensaje({
        tipo: "error",
        texto: "Error de conexión al guardar las redes sociales.",
      });
    } finally {
      setGuardando(false);
    }
  }

  async function handleCopiarEnlace() {
    if (!qrUrlCompleta) return;
    try {
      await navigator.clipboard.writeText(qrUrlCompleta);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Silencioso si el navegador restringe el portapapeles
    }
  }

  function handleDescargarPng() {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `qr-menu-${localSlug}.png`;
    link.click();
  }

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      {/* Tarjeta 1: Redes sociales y ubicación (opcionales) */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-6 lg:col-span-3">
        <header className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
            <Share2 className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              Redes sociales y ubicación (opcional)
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Agrega solo los enlaces que maneje {localNombre}. Si dejas un
              campo vacío, ese botón no aparecerá en el menú.
            </p>
          </div>
        </header>

        <form onSubmit={handleGuardarRedes} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[#FAFAFA]">
              Instagram
            </span>
            <input
              type="text"
              placeholder="https://instagram.com/tu_negocio"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[#FAFAFA]">Facebook</span>
            <input
              type="text"
              placeholder="https://facebook.com/tu_negocio"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#FAFAFA]">
              <MapPin className="h-3.5 w-3.5 text-[#A1A1AA]" />
              <span>Google Maps (ubicación o reseñas)</span>
            </span>
            <input
              type="text"
              placeholder="https://maps.app.goo.gl/..."
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              className="rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#7C7C84] focus:border-[#52525B] focus:outline-none"
            />
          </label>

          {mensaje && (
            <div
              role={mensaje.tipo === "error" ? "alert" : "status"}
              className={`flex items-start gap-2 rounded-[10px] border px-3 py-2 text-xs ${
                mensaje.tipo === "ok"
                  ? "border-[#4ADE80]/30 bg-[#0A2615] text-[#4ADE80]"
                  : "border-[#EF4444]/40 bg-[#2A1215] text-[#FCA5A5]"
              }`}
            >
              {mensaje.tipo === "error" && (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{mensaje.texto}</span>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7] disabled:opacity-50"
            >
              {guardando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>Guardar redes</span>
            </button>
          </div>
        </form>
      </div>

      {/* Tarjeta 2: Código QR único (solo lectura y descarga para el local) */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#111113] p-6 lg:col-span-2">
        <header className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
            <QrCode className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              Código QR único
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Respaldo imprimible y enlace para compartir tu menú.
            </p>
          </div>
        </header>

        {accesoQrActivo && codigoQr ? (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-xl border border-[#27272A] bg-white p-3">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt={`Código QR de ${localNombre}`}
                  className="h-40 w-40"
                />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center text-xs text-[#71717A]">
                  Generando QR…
                </div>
              )}
            </div>

            <div className="w-full rounded-[10px] border border-[#27272A] bg-[#09090B] px-3 py-2 text-center font-mono text-xs break-all text-[#A1A1AA]">
              /q/{codigoQr}
            </div>

            <div className="flex w-full flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleDescargarPng}
                disabled={!qrDataUrl}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-white px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E4E4E7] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Descargar PNG</span>
              </button>

              <button
                type="button"
                onClick={handleCopiarEnlace}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:bg-[#27272A]"
              >
                {copiado ? (
                  <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiado ? "Copiado" : "Copiar"}</span>
              </button>

              <a
                href={`/q/${codigoQr}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir menú QR"
                className="inline-flex items-center justify-center rounded-[10px] border border-[#27272A] bg-[#18181B] p-2 text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#27272A] bg-[#09090B] p-5 text-center">
            <QrCode className="h-6 w-6 text-[#52525B]" strokeWidth={1.5} />
            <p className="text-xs font-medium text-[#FAFAFA]">
              Módulo QR no activado
            </p>
            <p className="text-xs text-[#7C7C84]">
              Si necesitas el QR único para imprimir o compartir en redes,
              solicita su activación al administrador del servicio.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}