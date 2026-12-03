import { requirePermission } from "@/lib/auth/guard";
import { flashRedirect } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { updateExpenseAction } from "../../actions";

export const metadata = { title: "Modifier la dépense" };
const field = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const lbl = "mb-1.5 block text-sm font-medium";
const CATEGORIES = ["Matériel", "Fournitures", "Sous-traitance", "Transport", "Salaires", "Loyer et charges", "Communication", "Autre"];

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requirePermission("expenses.edit");
  if (!/^[0-9a-f-]{36}$/i.test(id)) flashRedirect("/expenses", "err", "Dépense introuvable.");
  const supabase = await createClient();
  const orgId = ctx.organization.id;
  const [{ data: e }, { data: depts }, { data: members }] = await Promise.all([
    supabase.from("expenses").select("id, category, description, amount, expense_date, department_id, responsible_membership_id, receipt_path, status").eq("id", id).eq("organization_id", orgId).maybeSingle(),
    supabase.from("departments").select("id, name").eq("organization_id", orgId).order("name"),
    supabase.from("memberships").select("id, profiles(full_name, email)").eq("organization_id", orgId).eq("status", "active"),
  ]);
  if (!e) flashRedirect("/expenses", "err", "Dépense introuvable.");
  if (e!.status !== "pending") flashRedirect("/expenses", "err", "Seule une dépense en attente de validation peut être modifiée.");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Modifier la dépense</h1>
      <form action={updateExpenseAction} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        <input type="hidden" name="id" value={e!.id} />
        <div><label htmlFor="category" className={lbl}>Catégorie</label>
          <input id="category" name="category" list="cats" required maxLength={60} defaultValue={e!.category} className={field} />
          <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist></div>
        <div><label htmlFor="amount" className={lbl}>Montant</label><input id="amount" name="amount" type="number" min="0" step="any" required defaultValue={Number(e!.amount)} className={field} /></div>
        <div><label htmlFor="expense_date" className={lbl}>Date</label><input id="expense_date" name="expense_date" type="date" required defaultValue={e!.expense_date} className={field} /></div>
        <div><label htmlFor="department" className={lbl}>Département</label>
          <select id="department" name="department" defaultValue={e!.department_id ?? ""} className={field}><option value="">Aucun département</option>{(depts ?? []).map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
        <div><label htmlFor="responsible" className={lbl}>Responsable</label>
          <select id="responsible" name="responsible" defaultValue={e!.responsible_membership_id ?? ""} className={field}><option value="">Aucun responsable</option>{(members ?? []).map((m: any) => <option key={m.id} value={m.id}>{m.profiles?.full_name || m.profiles?.email}</option>)}</select></div>
        <div><label htmlFor="description" className={lbl}>Description</label><input id="description" name="description" maxLength={500} defaultValue={e!.description ?? ""} className={field} /></div>
        <div className="sm:col-span-3"><label htmlFor="receipt" className={lbl}>Justificatif {e!.receipt_path ? "(un justificatif existe déjà : choisir un fichier le remplace)" : "(facultatif)"}</label>
          <input id="receipt" name="receipt" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:font-medium file:text-brand" /></div>
        <div className="flex gap-3 sm:col-span-3">
          <button className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Enregistrer</button>
          <Link href="/expenses" className="rounded-lg bg-white px-4 py-2.5 text-sm font-medium ring-1 ring-slate-300 hover:bg-slate-50">Annuler</Link>
        </div>
      </form>
    </div>
  );
}
