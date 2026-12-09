import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PosTerminal, type PosProduct } from "@/components/PosTerminal";
import type { Category } from "@/types/database";

export const metadata = {
  title: "Terminal Kasir (POS)",
};

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const user = await requireStaff("admin", "kasir");
  const supabase = await createClient();

  const [{ data: rawProducts }, { data: rawCategories }] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, sku, name, category_id, brand, selling_price, stock, warranty_months, image, categories(name)",
      )
      .order("name", { ascending: true }),
    supabase
      .from("categories")
      .select("id, name, slug, created_at, updated_at")
      .order("name", { ascending: true }),
  ]);

  const rows = (rawProducts ?? []) as unknown as Array<{
    id: number;
    sku: string;
    name: string;
    category_id: number;
    brand: string;
    selling_price: number;
    stock: number;
    warranty_months: number;
    image: string | null;
    categories: { name: string } | null;
  }>;

  const products: PosProduct[] = rows.map((p) => ({
    id: Number(p.id),
    sku: p.sku,
    name: p.name,
    category_id: Number(p.category_id),
    category_name: p.categories?.name ?? "-",
    brand: p.brand,
    selling_price: Number(p.selling_price),
    stock: p.stock,
    warranty_months: p.warranty_months,
    image: p.image,
  }));

  return (
    <PosTerminal
      initialProducts={products}
      categories={(rawCategories ?? []) as Category[]}
      cashierName={user.name}
    />
  );
}
