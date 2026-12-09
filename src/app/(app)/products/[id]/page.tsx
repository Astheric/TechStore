import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  PackagePlus,
  ShieldCheck,
  Tag,
  Barcode,
} from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatIndoDate, formatRupiah, warrantyLabel } from "@/lib/format";
import { StockBadge } from "@/components/StockBadge";
import { ProductThumbnail } from "@/components/ProductThumbnail";

export const metadata = {
  title: "Detail Produk",
};

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff();
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    notFound();
  }

  const supabase = await createClient();

  const showCostPrice = user.role !== "kasir";
  const canManage = user.role === "admin" || user.role === "gudang";

  const productSelect = showCostPrice
    ? "*, categories(name)"
    : "id, category_id, sku, name, brand, specifications, selling_price, stock, warranty_months, image, created_at, updated_at, categories(name)";

  const { data: rawProduct, error } = await supabase
    .from("products")
    .select(productSelect)
    .eq("id", numId)
    .single();

  if (error || !rawProduct) {
    notFound();
  }

  const product = rawProduct as unknown as {
    id: number;
    sku: string;
    name: string;
    brand: string;
    purchase_price?: number;
    selling_price: number;
    stock: number;
    warranty_months: number;
    specifications: string | null;
    image: string | null;
    created_at: string;
    updated_at: string;
    categories: { name: string } | null;
  };

  let recentPurchases: Array<{
    id: number;
    quantity: number;
    unit_cost: number;
    subtotal: number;
    purchases: {
      id: number;
      invoice_number: string;
      purchase_date: string;
      suppliers: { name: string } | null;
    } | null;
  }> = [];

  if (showCostPrice) {
    const { data: poRows } = await supabase
      .from("purchase_details")
      .select(
        "id, quantity, unit_cost, subtotal, purchases(id, invoice_number, purchase_date, suppliers(name))",
      )
      .eq("product_id", numId)
      .order("id", { ascending: false })
      .limit(5);

    recentPurchases = (poRows ?? []) as unknown as typeof recentPurchases;
  }

  const marginNominal = showCostPrice
    ? Number(product.selling_price) - Number(product.purchase_price ?? 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
              {product.sku}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {product.name}
            </h1>
          </div>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/purchases/create?product_id=${product.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <PackagePlus className="h-4 w-4" />
              Restock PO
            </Link>
            <Link
              href={`/products/${product.id}/edit`}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Pencil className="h-4 w-4" />
              Edit Produk
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <ProductThumbnail
            src={product.image}
            alt={product.name}
            size="lg"
            className="h-64"
          />

          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-500">
                <Barcode className="h-3.5 w-3.5" />
                SKU
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {product.sku}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-500">
                <Tag className="h-3.5 w-3.5" />
                Kategori
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {product.categories?.name ?? "-"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" />
                Garansi
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {warrantyLabel(product.warranty_months)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Harga Jual Retail
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
                {formatRupiah(product.selling_price)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Merek: {product.brand}
              </p>
            </div>

            {showCostPrice && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Harga Modal
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatRupiah(product.purchase_price ?? 0)}
                </p>
                <p className="mt-1 font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                  Margin: {formatRupiah(marginNominal)}
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Ketersediaan Stok
              </p>
              <div className="mt-3">
                <StockBadge stock={product.stock} />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Diperbarui {formatIndoDate(product.updated_at)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Spesifikasi Teknis Hardware
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {product.specifications || "Belum ada deskripsi spesifikasi."}
            </p>
          </div>

          {showCostPrice && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
                Riwayat Pembelian Terakhir
              </h2>
              {recentPurchases.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada catatan pembelian PO untuk produk ini.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase dark:border-slate-800">
                        <th className="pb-2 pr-3">No. PO</th>
                        <th className="pb-2 pr-3">Tanggal</th>
                        <th className="pb-2 pr-3">Supplier</th>
                        <th className="pb-2 pr-3 text-right">Qty</th>
                        <th className="pb-2 text-right">Harga Beli</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {recentPurchases.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 pr-3">
                            {row.purchases ? (
                              <Link
                                href={`/purchases/${row.purchases.id}`}
                                className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
                              >
                                {row.purchases.invoice_number}
                              </Link>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                            {row.purchases
                              ? formatIndoDate(row.purchases.purchase_date)
                              : "-"}
                          </td>
                          <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">
                            {row.purchases?.suppliers?.name ?? "-"}
                          </td>
                          <td className="py-2 pr-3 text-right font-mono tabular-nums">
                            +{row.quantity}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums">
                            {formatRupiah(row.unit_cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
