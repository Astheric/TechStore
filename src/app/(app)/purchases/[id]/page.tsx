import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatIndoDate, formatRupiah } from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";

export const metadata = {
  title: "Detail Purchase Order",
};

export const dynamic = "force-dynamic";

export default async function PurchaseDetailPage({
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

  const { data: rawPo, error } = await supabase
    .from("purchases")
    .select(
      "*, suppliers(id, name, phone, address), users(name, email), purchase_details(*, products(id, sku, name, brand))",
    )
    .eq("id", numId)
    .single();

  if (error || !rawPo) {
    notFound();
  }

  const po = rawPo as unknown as {
    id: number;
    invoice_number: string;
    purchase_date: string;
    total_amount: number;
    notes: string | null;
    created_at: string;
    suppliers: {
      id: number;
      name: string;
      phone: string;
      address: string | null;
    } | null;
    users: { name: string; email: string } | null;
    purchase_details: Array<{
      id: number;
      quantity: number;
      unit_cost: number;
      subtotal: number;
      products: {
        id: number;
        sku: string;
        name: string;
        brand: string;
      } | null;
    }>;
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
              {po.invoice_number}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Detail Purchase Order (Stok Masuk)
            </h1>
          </div>
        </div>

        <PrintButton label="Cetak Faktur PO" />
      </div>

      <div className="print-reset rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400">
              TechStore POS — Dokumen Pengadaan
            </p>
            <h2 className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
              {po.invoice_number}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tanggal Masuk: {formatIndoDate(po.purchase_date)} · Dicatat:{" "}
              {po.users?.name ?? "-"}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Supplier
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {po.suppliers?.name ?? "-"}
            </p>
            {po.suppliers?.phone && (
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                Telp: {po.suppliers.phone}
              </p>
            )}
            {po.suppliers?.address && (
              <p className="mt-0.5 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                {po.suppliers.address}
              </p>
            )}
          </div>
        </div>

        {po.notes && (
          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
            <span className="font-semibold">Catatan PO:</span> {po.notes}
          </div>
        )}

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                <th className="pb-3 pr-3">Kode SKU</th>
                <th className="pb-3 pr-3">Nama Produk</th>
                <th className="pb-3 pr-3 text-center">Qty</th>
                <th className="pb-3 pr-3 text-right">Harga Beli Satuan</th>
                <th className="pb-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {po.purchase_details.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-3 font-mono text-xs text-slate-500">
                    {item.products?.sku ?? "-"}
                  </td>
                  <td className="py-3 pr-3 font-medium text-slate-900 dark:text-white">
                    {item.products?.name ?? "Produk"}
                  </td>
                  <td className="py-3 pr-3 text-center font-mono font-semibold tabular-nums">
                    +{item.quantity}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">
                    {formatRupiah(item.unit_cost)}
                  </td>
                  <td className="py-3 text-right font-mono font-semibold tabular-nums">
                    {formatRupiah(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Pembelian
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {formatRupiah(po.total_amount)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
