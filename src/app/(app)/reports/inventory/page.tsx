import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LOW_STOCK_THRESHOLD, formatRupiah } from "@/lib/format";
import { StockBadge } from "@/components/StockBadge";
import { PrintButton } from "@/components/PrintButton";
import { CsvExportButton } from "@/components/CsvExportButton";
import type { Category } from "@/types/database";

export const metadata = {
  title: "Laporan Stok & Valuasi",
};

export const dynamic = "force-dynamic";

export default async function InventoryReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    status?: string;
  }>;
}) {
  await requireStaff("admin", "gudang");
  const sp = await searchParams;

  const categoryFilter = sp.category || "all";
  const statusFilter = sp.status || "all";

  const supabase = await createClient();
  const [{ data: rawProducts }, { data: rawCategories }] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, sku, name, category_id, brand, purchase_price, selling_price, stock, categories(name)",
      )
      .order("stock", { ascending: true }),
    supabase
      .from("categories")
      .select("id, name, slug, created_at, updated_at")
      .order("name", { ascending: true }),
  ]);

  type InventoryProductRow = {
    id: number;
    sku: string;
    name: string;
    category_id: number;
    brand: string;
    purchase_price: number;
    selling_price: number;
    stock: number;
    categories: { name: string } | null;
  };

  const allProducts = (rawProducts ?? []) as unknown as InventoryProductRow[];
  const categories = (rawCategories ?? []) as Category[];

  const catIdNum =
    categoryFilter !== "all" ? Number(categoryFilter) : undefined;

  const filtered = allProducts.filter((p) => {
    if (catIdNum !== undefined && Number.isInteger(catIdNum)) {
      if (Number(p.category_id) !== catIdNum) return false;
    }
    if (statusFilter === "low") {
      return p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD;
    }
    if (statusFilter === "out") {
      return p.stock === 0;
    }
    if (statusFilter === "safe") {
      return p.stock > LOW_STOCK_THRESHOLD;
    }
    return true;
  });

  let totalUnits = 0;
  let totalCostValuation = 0;
  let totalRetailPotential = 0;
  let lowStockCount = 0;

  for (const p of filtered) {
    totalUnits += p.stock;
    totalCostValuation += p.stock * Number(p.purchase_price);
    totalRetailPotential += p.stock * Number(p.selling_price);
    if (p.stock <= LOW_STOCK_THRESHOLD) lowStockCount += 1;
  }

  const csvHeaders = [
    "SKU",
    "Nama Produk",
    "Kategori",
    "Merek",
    "Stok Fisik",
    "Harga Modal (Rp)",
    "Harga Jual (Rp)",
    "Valuasi Modal (Rp)",
    "Potensi Retail (Rp)",
  ];

  const csvRows = filtered.map((p) => [
    p.sku,
    p.name,
    p.categories?.name ?? "-",
    p.brand,
    p.stock,
    Number(p.purchase_price),
    Number(p.selling_price),
    p.stock * Number(p.purchase_price),
    p.stock * Number(p.selling_price),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Laporan Inventaris &amp; Valuasi Stok
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Nilai aset barang gudang berdasarkan harga modal &amp; estimasi
            omzet retail.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <PrintButton label="Cetak Laporan" />
          <CsvExportButton
            filename="laporan-inventaris-valuasi.csv"
            headers={csvHeaders}
            rows={csvRows}
          />
        </div>
      </div>

      <form
        method="GET"
        className="no-print flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Kategori
          </label>
          <select
            name="category"
            defaultValue={categoryFilter}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Status Stok
          </label>
          <select
            name="status"
            defaultValue={statusFilter}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="all">Semua Status</option>
            <option value="safe">Aman (&gt; {LOW_STOCK_THRESHOLD})</option>
            <option value="low">Menipis (1 - {LOW_STOCK_THRESHOLD})</option>
            <option value="out">Habis (0)</option>
          </select>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Filter Stok
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            SKU &amp; Unit Fisik
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {filtered.length} SKU
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {totalUnits} total unit barang
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Valuasi Modal
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatRupiah(totalCostValuation)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Potensi Omzet Retail
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatRupiah(totalRetailPotential)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-xs dark:border-amber-900/50 dark:bg-amber-950/20">
          <p className="text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">
            Perlu Restock (&le; {LOW_STOCK_THRESHOLD})
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-300">
            {lowStockCount} SKU
          </p>
        </div>
      </div>

      <div className="print-reset overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <th className="px-5 py-3.5">SKU &amp; Produk</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Status Stok</th>
                <th className="px-4 py-3.5 text-right">Harga Modal</th>
                <th className="px-4 py-3.5 text-right">Valuasi Modal</th>
                <th className="px-5 py-3.5 text-right">Potensi Retail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3">
                    <Link
                      href={`/products/${p.id}`}
                      className="font-medium text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                    >
                      {p.name}
                    </Link>
                    <p className="font-mono text-[11px] text-slate-400">
                      {p.sku}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {p.categories?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    <StockBadge stock={p.stock} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {formatRupiah(p.purchase_price)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(p.stock * Number(p.purchase_price))}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatRupiah(p.stock * Number(p.selling_price))}
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada data inventaris yang cocok dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
