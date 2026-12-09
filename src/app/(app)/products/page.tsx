import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  ProductsCatalog,
  type ProductCatalogItem,
} from "@/components/ProductsCatalog";
import type { Category } from "@/types/database";

export const metadata = {
  title: "Katalog Produk",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ low_stock?: string }>;
}) {
  const user = await requireStaff();
  const sp = await searchParams;
  const supabase = await createClient();

  const showCostPrice = user.role !== "kasir";
  const canManage = user.role === "admin" || user.role === "gudang";

  const productSelect = showCostPrice
    ? "id, sku, name, category_id, brand, purchase_price, selling_price, stock, warranty_months, image, categories(name)"
    : "id, sku, name, category_id, brand, selling_price, stock, warranty_months, image, categories(name)";

  const [{ data: rawProducts }, { data: rawCategories }] = await Promise.all([
    supabase
      .from("products")
      .select(productSelect)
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
    purchase_price?: number;
    selling_price: number;
    stock: number;
    warranty_months: number;
    image: string | null;
    categories: { name: string } | null;
  }>;

  const products: ProductCatalogItem[] = rows.map((p) => ({
    id: Number(p.id),
    sku: p.sku,
    name: p.name,
    category_id: Number(p.category_id),
    category_name: p.categories?.name ?? "-",
    brand: p.brand,
    purchase_price: showCostPrice ? p.purchase_price : undefined,
    selling_price: Number(p.selling_price),
    stock: p.stock,
    warranty_months: p.warranty_months,
    image: p.image,
  }));

  return (
    <ProductsCatalog
      initialProducts={products}
      categories={(rawCategories ?? []) as Category[]}
      canManage={canManage}
      showCostPrice={showCostPrice}
      initialLowStockOnly={sp.low_stock === "1"}
    />
  );
}
