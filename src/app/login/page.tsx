import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Iniciar sesión — Menú NFC",
};

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    redirect("/panel");
  }

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#09090B] px-4 py-8 text-[#FAFAFA] antialiased selection:bg-white selection:text-[#09090B]">
      {/* Iluminación radial sutil detrás de la tarjeta (bórrala si prefieres fondo plano) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(250, 250, 250, 0.045) 0%, rgba(9, 9, 11, 0) 60%)",
        }}
      />

      <LoginForm />
    </main>
  );
}