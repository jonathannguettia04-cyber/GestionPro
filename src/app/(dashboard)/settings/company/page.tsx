import { Flash } from "@/components/ui/flash";
import { requirePermission } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";
import { updateCompanyAction } from "./actions";

export const metadata = { title: "Entreprise" };
const field = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const label = "mb-1.5 block text-sm font-medium";

export default async function CompanySettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const ctx = await requirePermission("settings.manage");
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("name, phone, address, email, logo_path").eq("id", ctx.organization.id).maybeSingle();
  let logoUrl: string | null = null;
  if (org?.logo_path) {
    const { data } = await supabase.storage.from("organization-assets").createSignedUrl(org.logo_path, 300);
    logoUrl = data?.signedUrl ?? null;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Flash ok={sp.ok} err={sp.err} />
      <h1 className="text-2xl font-semibold tracking-tight">Entreprise</h1>
      <form action={updateCompanyAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div><label htmlFor="name" className={label}>Nom de l'entreprise</label>
          <input id="name" name="name" required minLength={2} maxLength={120} defaultValue={org?.name ?? ""} className={field} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="phone" className={label}>Téléphone</label><input id="phone" name="phone" maxLength={30} defaultValue={org?.phone ?? ""} className={field} /></div>
          <div><label htmlFor="email" className={label}>E-mail</label><input id="email" name="email" type="email" maxLength={254} defaultValue={org?.email ?? ""} className={field} /></div>
        </div>
        <div><label htmlFor="address" className={label}>Adresse</label><input id="address" name="address" maxLength={300} defaultValue={org?.address ?? ""} className={field} /></div>
        <div>
          <label htmlFor="logo" className={label}>Logo (affiché sur les devis et factures PDF)</label>
          {logoUrl && <div className="mb-3 inline-block rounded-lg border border-slate-200 bg-slate-50 p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={logoUrl} alt="Logo actuel" className="max-h-16 max-w-[12rem] object-contain" /></div>}
          <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:font-medium file:text-brand" />
          <p className="mt-1 text-xs text-slate-500">PNG, JPEG ou WebP, 2 Mo maximum. Laissez vide pour conserver le logo actuel.</p>
        </div>
        <button className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Enregistrer</button>
      </form>
    </div>
  );
}
