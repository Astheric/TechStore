import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  SuppliersManager,
  type SupplierWithCount,
} from "@/components/SuppliersManager";

export const metadata = {
  title: "Data Supplier",
};

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  await requireStaff("admin", "gudang");
  const supabase = await createClient();

  const [{ data: suppliers }, { data: purchases }] = await Promise.all([
    supabase
      .from("suppliers")
      .select("id, name, phone, address")
      .order("name", { ascending: true }),
    supabase.from("purchases").select("supplier_id"),
  ]);

  const counts = new Map<number, number>();
  for (const p of purchases ?? []) {
    counts.set(p.supplier_id, (counts.get(p.supplier_id) ?? 0) + 1);
  }

  const enriched: SupplierWithCount[] = (suppliers ?? []).map((s) => ({
    id: Number(s.id),
    name: s.name,
    phone: s.phone,
    address: s.address,
    purchaseCount: counts.get(Number(s.id)) ?? 0,
  }));

  return <SuppliersManager initialSuppliers={enriched} />;
}
