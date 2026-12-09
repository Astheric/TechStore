import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getJakartaDateString } from "@/lib/format";
import {
  PurchaseCreateForm,
  type PurchaseProductOption,
} from "@/components/PurchaseCreateForm";
import type { Supplier } from "@/types/database";

export const metadata = {
  title: "Catat Pembelian (PO)",
};

export const dynamic = "force-dynamic";

export default async function CreatePurchasePage({
  searchParams,
}: {
  searchParams: Promise<{ product_id?: string }>;
}) {
  await requireStaff("admin", "gudang");
  const sp = await searchParams;
  const parsedProductId = sp.product_id ? Number(sp.product_id) : undefined;
  const preselectedProductId =
    parsedProductId && Number.isInteger(parsedProductId)
      ? parsedProductId
      : undefined;

  const supabase = await createClient();

  const [{ data: suppliers }, { data: products }] = await Promise.all([
    supabase.from("suppliers").select("*").order("name", { ascending: true }),
    supabase
      .from("products")
      .select("id, sku, name, purchase_price, stock")
      .order("name", { ascending: true }),
  ]);

  return (
    <PurchaseCreateForm
      suppliers={(suppliers ?? []) as Supplier[]}
      products={(products ?? []) as PurchaseProductOption[]}
      todayDate={getJakartaDateString()}
      preselectedProductId={preselectedProductId}
    />
  );
}
