import type { createClient } from "@/lib/supabase/server";

export type PdfLogo = { bytes: Uint8Array; type: "png" | "jpg" };

/** Télécharge le logo de l'entreprise (bucket privé) pour l'intégrer au PDF. Ne lève jamais : sans logo, le PDF reste valide. */
export async function loadOrgLogo(supabase: Awaited<ReturnType<typeof createClient>>, path?: string | null): Promise<PdfLogo | undefined> {
  if (!path) return undefined;
  try {
    const { data, error } = await supabase.storage.from("organization-assets").download(path);
    if (error || !data) { console.error("[pdf] logo introuvable", path, error?.message); return undefined; }
    const bytes = new Uint8Array(await data.arrayBuffer());
    const ext = path.split(".").pop()?.toLowerCase();
    if (ext === "png") return { bytes, type: "png" };
    if (ext === "jpg" || ext === "jpeg") return { bytes, type: "jpg" };
    if (ext === "webp") { // pdf-lib ne lit pas le WebP : conversion en PNG
      const sharp = (await import("sharp")).default;
      return { bytes: new Uint8Array(await sharp(bytes).png().toBuffer()), type: "png" };
    }
  } catch (e) { console.error("[pdf] logo ignoré", e); }
  return undefined;
}
