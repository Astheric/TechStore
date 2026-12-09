"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  AlertTriangle,
  Eye,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  LOW_STOCK_THRESHOLD,
  formatRupiah,
  warrantyLabel,
} from "@/lib/format";
import { ProductThumbnail } from "@/components/ProductThumbnail";
import { StockBadge } from "@/components/StockBadge";
import type { Category } from "@/types/database";

export interface ProductCatalogItem {
  id: number;
  sku: string;
  name: string;
  category_id: number;
  category_name: string;
  brand: string;
  purchase_price?: number;
  selling_price: number;
  stock: number;
  warranty_months: number;
  image: string | null;
}

interface ProductsCatalogProps {
  initialProducts: ProductCatalogItem[];
  categories: Category[];
  canManage: boolean;
  showCostPrice: boolean;
  initialLowStockOnly?: boolean;
}

export function ProductsCatalog({
  initialProducts,
  categories,
  canManage,
  showCostPrice,
  initialLowStockOnly = false,
}: ProductsCatalogProps) {
  const router = useRouter();
  const [products, setProducts] =
    useState<ProductCatalogItem[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<number | "all">("all");
  const [lowStockOnly, setLowStockOnly] = useState(initialLowStockOnly);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleDelete = async (p: ProductCatalogItem) => {
    if (!confirm(`Hapus produk "${p.name}" (${p.sku})?`)) return;
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase.from("products").delete().eq("id", p.id);

    if (error) {
      const isFk =
        error.code === "23503" ||
        error.message.toLowerCase().includes("foreign key");
      setFeedback({
        type: "error",
        text: isFk
          ? `Produk "${p.name}" tidak dapat dihapus karena sudah tercatat pada riwayat penjualan atau pembelian.`
          : error.message,
      });
      return;
    }

    setProducts((prev) => prev.filter((item) => item.id !== p.id));
    setFeedback({
      type: "success",
      text: `Produk "${p.name}" berhasil dihapus.`,
    });
    router.refresh();
  };

  const filtered = products.filter((p) => {
    if (categoryFilter !== "all" && p.category_id !== categoryFilter) {
      return false;
    }
    if (lowStockOnly && p.stock > LOW_STOCK_THRESHOLD) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    );
  });

  const lowStockTotal = products.filter(
    (p) => p.stock <= LOW_STOCK_THRESHOLD,
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Katalog Produk Hardware
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Menampilkan {filtered.length} dari {products.length} total SKU
            terdaftar.
          </p>
        </div>

        {canManage && (
          <Link
            href="/products/create"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Produk
          </Link>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, SKU, atau brand..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <select
            value={String(categoryFilter)}
            onChange={(e) =>
              setCategoryFilter(
                e.target.value === "all" ? "all" : Number(e.target.value),
              )
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setLowStockOnly((prev) => !prev)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            lowStockOnly
              ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          Stok Menipis (&le; {LOW_STOCK_THRESHOLD}) ·{" "}
          <span className="font-mono tabular-nums">{lowStockTotal}</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <th className="px-5 py-3.5">Produk &amp; SKU</th>
                <th className="px-4 py-3.5">Kategori</th>
                {showCostPrice && (
                  <th className="px-4 py-3.5 text-right">Harga Modal</th>
                )}
                <th className="px-4 py-3.5 text-right">Harga Jual</th>
                <th className="px-4 py-3.5">Stok</th>
                <th className="px-4 py-3.5">Garansi</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <ProductThumbnail
                        src={p.image}
                        alt={p.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/products/${p.id}`}
                          className="block truncate font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                        >
                          {p.name}
                        </Link>
                        <p className="font-mono text-xs text-slate-400">
                          {p.sku} · {p.brand}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {p.category_name}
                  </td>
                  {showCostPrice && (
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatRupiah(p.purchase_price ?? 0)}
                    </td>
                  )}
                  <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(p.selling_price)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StockBadge stock={p.stock} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                    {warrantyLabel(p.warranty_months)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/products/${p.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                      </Link>
                      {canManage && (
                        <>
                          <Link
                            href={`/products/${p.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={showCostPrice ? 7 : 6}
                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Tidak ada produk yang cocok dengan kriteria pencarian.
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
