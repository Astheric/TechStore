import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "@/components/ProductForm";
import type { Category } from "@/types/database";

export const metadata = {
  title: "Tambah Produk",
};

export const dynamic = "force-dynamic";

export default async function CreateProductPage() {
  await requireStaff("admin", "gudang");
  const supabase = await createClient();

  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  return <ProductForm categories={(data ?? []) as Category[]} />;
}
