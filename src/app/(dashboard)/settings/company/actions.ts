"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { dbMessage, flashRedirect } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";

const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MAX_LOGO = 2 * 1024 * 1024;
const BACK = "/settings/company";

export async function updateCompanyAction(formData: FormData) {
  const ctx = await requirePermission("settings.manage");
  const parsed = z.object({
    name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(120, "Nom trop long (120 caractères max)."),
    phone: z.string().trim().max(30, "Téléphone trop long."),
    address: z.string().trim().max(300, "Adresse trop longue."),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("E-mail professionnel invalide.").max(254)]),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) flashRedirect(BACK, "err", parsed.error.issues[0].message);
  const p = parsed.data!;

  const logo = formData.get("logo");
  const hasLogo = logo instanceof File && logo.size > 0;
  if (hasLogo && !LOGO_TYPES[logo.type]) flashRedirect(BACK, "err", "Logo : formats acceptés PNG, JPEG ou WebP.");
  if (hasLogo && logo.size > MAX_LOGO) flashRedirect(BACK, "err", "Logo : 2 Mo maximum.");

  const supabase = await createClient();
  const orgId = ctx.organization.id;
  const { data: current } = await supabase.from("organizations").select("logo_path").eq("id", orgId).maybeSingle();

  let newPath: string | null = null;
  if (hasLogo) {
    newPath = `${orgId}/logo-${Date.now()}.${LOGO_TYPES[logo.type]}`;
    const up = await supabase.storage.from("organization-assets").upload(newPath, logo, { contentType: logo.type });
    if (up.error) flashRedirect(BACK, "err", "Le logo n'a pas pu être envoyé. Rien n'a été modifié.");
  }

  const { data, error } = await supabase.from("organizations")
    .update({ name: p.name, phone: p.phone || null, address: p.address || null, email: p.email || null, ...(newPath ? { logo_path: newPath } : {}) })
    .eq("id", orgId).select("id");
  if (error || !data?.length) {
    if (newPath) await supabase.storage.from("organization-assets").remove([newPath]);
    flashRedirect(BACK, "err", error ? dbMessage(error, "Enregistrement impossible.") : "Modification non autorisée (réservée au propriétaire et aux administrateurs).");
  }
  if (newPath && current?.logo_path) await supabase.storage.from("organization-assets").remove([current.logo_path]);

  revalidatePath("/", "layout"); // le nom affiché dans la barre latérale est mis à jour partout
  flashRedirect(BACK, "ok", "Informations de l'entreprise enregistrées.");
}
