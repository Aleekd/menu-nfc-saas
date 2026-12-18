import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function SuperadminPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  // Protección estricta en servidor (solo SUPERADMIN)
  if (session.rol !== "SUPERADMIN") {
    redirect("/panel");
  }

  return (
    <section className="flex min-h-64 flex-col items-start justify-center gap-2 rounded-2xl border border-[#27272A] bg-[#111113] p-6 sm:p-8">
      <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#27272A] bg-[#18181B] text-[#A1A1AA]">
        <ShieldCheck
          aria-hidden="true"
          className="h-4 w-4"
          strokeWidth={1.75}
        />
      </div>
      <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.15px] text-[#FAFAFA]">
        Consola de Superadministrador
      </h2>
      <p className="max-w-prose text-sm leading-5 text-[#A1A1AA] text-pretty">
        Sección exclusiva para el dueño de la plataforma. En el Sprint 3 aquí
        administrarás el alta de locales, usuarios (&lt;slug&gt;-adm /
        &lt;slug&gt;-ger), renovación de suscripciones (+1/+12 meses) y control
        de stickers y 3 repuestos gratuitos.
      </p>
    </section>
  );
}