import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "@/components/ProductForm";
import type { Category, Product } from "@/types/database";

export const metadata = {
  title: "Edit Produk",
};

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff("admin", "gudang");
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    notFound();
  }

  const supabase = await createClient();

  const [{ data: product, error }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", numId).single(),
    supabase.from("categories").select("*").order("name", { ascending: true }),
  ]);

  if (error || !product) {
    notFound();
  }

  return (
    <ProductForm
      product={product as Product}
      categories={(categories ?? []) as Category[]}
    />
  );
}
