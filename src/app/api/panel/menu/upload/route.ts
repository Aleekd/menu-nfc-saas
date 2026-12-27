import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireMenuEditor, resolveTargetLocalId } from "@/lib/panel-auth";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  const auth = await requireMenuEditor();
  if (!auth.ok) return auth.response;

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "menu-images";

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      {
        error:
          "Supabase Storage no está configurado en .env (faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY).",
      },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const carpetaRaw = formData.get("carpeta");
    const localIdRaw = formData.get("localId");

    const localId = resolveTargetLocalId(auth.session, localIdRaw);
    if (!localId) {
      return NextResponse.json(
        { error: "Debes indicar el local destino." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió ningún archivo de imagen." },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Formato no permitido. Usa JPG, PNG o WebP." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "La imagen debe pesar máximo 4 MB." },
        { status: 400 }
      );
    }

    const carpeta =
      carpetaRaw === "promociones" ? "promociones" : "productos";
    const sufijo = crypto.randomBytes(8).toString("hex");
    const objectPath = `${localId}/${carpeta}/${Date.now()}-${sufijo}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();

    const uploadHeaders: Record<string, string> = {
      apikey: serviceRoleKey,
      "Content-Type": file.type,
      "x-upsert": "true",
    };

    // Las Secret Keys nuevas (sb_secret_...) no son JWT y se autentican solo con "apikey"
    if (!serviceRoleKey.startsWith("sb_secret_")) {
      uploadHeaders.Authorization = `Bearer ${serviceRoleKey}`;
    }

    const uploadRes = await fetch(
      `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: "POST",
        headers: uploadHeaders,
        body: arrayBuffer,
      }
    );

    if (!uploadRes.ok) {
      const detalle = await uploadRes.text().catch(() => "");
      console.error("Supabase Storage error:", uploadRes.status, detalle);
      return NextResponse.json(
        {
          error: `Error al subir imagen a Supabase Storage (HTTP ${uploadRes.status}). Verifica que exista el bucket "${bucket}".`,
        },
        { status: 502 }
      );
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
    return NextResponse.json({ ok: true, url: publicUrl, path: objectPath });
  } catch (error) {
    console.error("Error en POST /api/panel/menu/upload:", error);
    return NextResponse.json(
      { error: "No se pudo procesar la carga de la imagen." },
      { status: 500 }
    );
  }
}