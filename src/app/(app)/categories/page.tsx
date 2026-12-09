import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  CategoriesManager,
  type CategoryWithCount,
} from "@/components/CategoriesManager";

export const metadata = {
  title: "Kategori Produk",
};

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const user = await requireStaff();
  const supabase = await createClient();

  const [{ data: cats }, { data: prods }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug")
      .order("name", { ascending: true }),
    supabase.from("products").select("category_id"),
  ]);

  const counts = new Map<number, number>();
  for (const p of prods ?? []) {
    counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
  }

  const enriched: CategoryWithCount[] = (cats ?? []).map((c) => ({
    id: Number(c.id),
    name: c.name,
    slug: c.slug,
    productCount: counts.get(Number(c.id)) ?? 0,
  }));

  return (
    <CategoriesManager
      initialCategories={enriched}
      canManage={user.role === "admin" || user.role === "gudang"}
    />
  );
}
