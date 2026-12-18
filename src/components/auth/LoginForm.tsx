"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Nfc,
  User,
} from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError("Ingresa tu usuario y contraseña para continuar.");
      return;
    }

    setCargando(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "No se pudo iniciar sesión.");
        setCargando(false);
        return;
      }

      // Redirige al panel y refresca Server Components con la nueva cookie HttpOnly
      router.push("/panel");
      router.refresh();
    } catch {
      setError("Error de conexión. Verifica que el servidor esté encendido.");
      setCargando(false);
    }
  }

  return (
    <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-6">
      {/* Tarjeta central de inicio de sesión */}
      <article className="flex w-full flex-col gap-6 rounded-2xl border border-[#27272A] bg-[#111113] p-6 shadow-2xl sm:p-8">
        {/* 1. Encabezado de marca */}
        <header className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#09090B]">
            <Nfc aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="flex flex-col">
            <span className="text-[15px] leading-5 font-semibold tracking-[-0.15px] text-[#FAFAFA]">
              Menú NFC
            </span>
            <span className="text-xs leading-4 text-[#A1A1AA]">
              Panel de Gestión
            </span>
          </div>
        </header>

        {/* 2. Título de sección y texto auxiliar */}
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-[#FAFAFA] text-balance">
            Iniciar sesión
          </h1>
          <p className="text-sm leading-5 text-[#A1A1AA] text-pretty">
            Ingresa con tu usuario asignado para administrar tu local.
          </p>
        </div>

        {/* Formulario de acceso */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {/* 3. Campo 1: Usuario */}
          <label className="flex w-full flex-col gap-2">
            <span className="text-[13px] leading-[18px] font-medium text-[#FAFAFA]">
              Usuario
            </span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 flex items-center text-[#A1A1AA]"
              >
                <User className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="ej. la-cantina-adm"
                required
                disabled={cargando}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-[10px] border border-[#27272A] bg-[#09090B] py-2.5 pr-3 pl-9 text-sm leading-5 text-[#FAFAFA] placeholder:text-[#7C7C84] transition-colors duration-150 focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none disabled:opacity-60"
              />
            </div>
          </label>

          {/* 4. Campo 2: Contraseña */}
          <div className="flex w-full flex-col gap-2">
            <label
              htmlFor="password"
              className="text-[13px] leading-[18px] font-medium text-[#FAFAFA]"
            >
              Contraseña
            </label>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 flex items-center text-[#A1A1AA]"
              >
                <Lock className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <input
                id="password"
                name="password"
                type={mostrarPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                required
                disabled={cargando}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[10px] border border-[#27272A] bg-[#09090B] py-2.5 pr-10 pl-9 text-sm leading-5 text-[#FAFAFA] placeholder:text-[#7C7C84] transition-colors duration-150 focus:border-[#52525B] focus:ring-1 focus:ring-[#52525B] focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((prev) => !prev)}
                aria-label={
                  mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                aria-pressed={mostrarPassword}
                className="absolute right-1.5 inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#A1A1AA] transition-colors duration-150 hover:bg-[#18181B] hover:text-[#FAFAFA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#52525B]"
              >
                {mostrarPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          {/* Aviso de error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs leading-4 text-red-400"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 5. Botón principal de ancho completo */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={cargando}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-white px-4 py-2.5 text-sm leading-5 font-semibold text-[#09090B] transition-colors duration-150 hover:bg-[#E4E4E7] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#111113] active:opacity-90 disabled:pointer-events-none disabled:opacity-50"
            >
              {cargando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Validando credenciales…</span>
                </>
              ) : (
                <span>Entrar al panel</span>
              )}
            </button>
          </div>
        </form>
      </article>

      {/* 6. Pie discreto debajo de la tarjeta */}
      <p className="px-2 text-center text-xs leading-4 text-[#7C7C84] text-pretty">
        ¿Problemas con tu acceso? Solicita el restablecimiento al administrador
        de la plataforma.
      </p>
    </div>
  );
}