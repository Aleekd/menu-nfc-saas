import { ExternalLink, MapPin } from "lucide-react";

type VarianteRedes = "bar-oscuro" | "bar-blanco" | "cafe-blanco" | "cafe-oscuro";

interface RedesSocialesMenuProps {
  instagramUrl: string | null;
  facebookUrl: string | null;
  googleMapsUrl: string | null;
  variante: VarianteRedes;
}

const ESTILOS: Record<
  VarianteRedes,
  { border: string; title: string; btn: string; sub: string }
> = {
  "bar-oscuro": {
    border: "border-[#27272A]",
    title: "text-[#7C7C84]",
    btn: "border-[#27272A] bg-[#111113] text-[#FAFAFA] hover:bg-[#18181B]",
    sub: "text-[#7C7C84]",
  },
  "bar-blanco": {
    border: "border-[#E4E4E7]",
    title: "text-[#71717A]",
    btn: "border-[#E4E4E7] bg-white text-[#09090B] hover:bg-[#F4F4F5]",
    sub: "text-[#71717A]",
  },
  "cafe-blanco": {
    border: "border-[#E7E5E4]",
    title: "text-[#78716C]",
    btn: "border-[#E7E5E4] bg-white text-[#1C1917] hover:border-[#D6D3D1]",
    sub: "text-[#78716C]",
  },
  "cafe-oscuro": {
    border: "border-[#292524]",
    title: "text-[#A8A29E]",
    btn: "border-[#292524] bg-[#1C1917] text-[#FAF9F6] hover:border-[#44403C]",
    sub: "text-[#A8A29E]",
  },
};

function IconoInstagram({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function IconoFacebook({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function RedesSocialesMenu({
  instagramUrl,
  facebookUrl,
  googleMapsUrl,
  variante,
}: RedesSocialesMenuProps) {
  const enlaces = [
    instagramUrl
      ? {
          id: "instagram",
          label: "Instagram",
          href: instagramUrl,
          icon: <IconoInstagram className="h-4 w-4 shrink-0" />,
        }
      : null,
    facebookUrl
      ? {
          id: "facebook",
          label: "Facebook",
          href: facebookUrl,
          icon: <IconoFacebook className="h-4 w-4 shrink-0" />,
        }
      : null,
    googleMapsUrl
      ? {
          id: "maps",
          label: "Google Maps",
          href: googleMapsUrl,
          icon: <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  if (enlaces.length === 0) return null;

  const ui = ESTILOS[variante];

  return (
    <section
      aria-label="Redes sociales y ubicación"
      className={`border-t px-4 py-5 ${ui.border}`}
    >
      <p
        className={`mb-3 text-center text-[11px] font-semibold tracking-[0.12em] uppercase ${ui.title}`}
      >
        Síguenos y encuéntranos
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {enlaces.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors duration-150 ${ui.btn}`}
          >
            {item.icon}
            <span>{item.label}</span>
            <ExternalLink
              className={`h-3 w-3 shrink-0 ${ui.sub}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </a>
        ))}
      </div>
    </section>
  );
}