import Link from "next/link";
import { notFound, forbidden } from "next/navigation";
import { ArrowLeft, Printer, FileText } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatIndoDate,
  formatRupiah,
  paymentMethodLabel,
  warrantyLabel,
} from "@/lib/format";
import type { PaymentMethod } from "@/types/database";

export const metadata = {
  title: "Detail Penjualan",
};

export const dynamic = "force-dynamic";

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff("admin", "kasir");
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    notFound();
  }

  const supabase = await createClient();

  const { data: rawSale, error } = await supabase
    .from("sales")
    .select(
      "id, user_id, invoice_code, customer_name, payment_method, total_price, paid_amount, change_amount, created_at, users(name, email), sale_details(id, quantity, unit_price, serial_number, subtotal, products(id, sku, name, warranty_months))",
    )
    .eq("id", numId)
    .single();

  if (error || !rawSale) {
    notFound();
  }

  const sale = rawSale as unknown as {
    id: number;
    user_id: string;
    invoice_code: string;
    customer_name: string | null;
    payment_method: PaymentMethod;
    total_price: number;
    paid_amount: number;
    change_amount: number;
    created_at: string;
    users: { name: string; email: string } | null;
    sale_details: Array<{
      id: number;
      quantity: number;
      unit_price: number;
      serial_number: string | null;
      subtotal: number;
      products: {
        id: number;
        sku: string;
        name: string;
        warranty_months: number;
      } | null;
    }>;
  };

  if (user.role === "kasir" && sale.user_id !== user.id) {
    forbidden();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/sales"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
              {sale.invoice_code}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Detail Transaksi Penjualan
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/sales/${sale.id}/receipt?format=thermal`}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Struk Thermal 80mm
          </Link>
          <Link
            href={`/sales/${sale.id}/receipt?format=a5`}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
          >
            <FileText className="h-4 w-4" />
            Invoice Garansi A5
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
            Rincian Barang Terjual
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                  <th className="pb-3 pr-3">Produk &amp; Garansi</th>
                  <th className="pb-3 pr-3">Serial Number (S/N)</th>
                  <th className="pb-3 pr-3 text-center">Qty</th>
                  <th className="pb-3 pr-3 text-right">Harga Satuan</th>
                  <th className="pb-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sale.sale_details.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {item.products?.name ?? "Produk"}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {item.products?.sku ?? "-"} · Garansi:{" "}
                        {warrantyLabel(item.products?.warranty_months ?? 0)}
                      </p>
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {item.serial_number || "-"}
                    </td>
                    <td className="py-3 pr-3 text-center font-mono tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums">
                      {formatRupiah(item.unit_price)}
                    </td>
                    <td className="py-3 text-right font-mono font-semibold tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Informasi Pembayaran
          </h2>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Nomor Invoice</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {sale.invoice_code}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Waktu</span>
              <span className="text-slate-800 dark:text-slate-200">
                {formatIndoDate(sale.created_at, true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pelanggan</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {sale.customer_name || "Pelanggan Umum"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Kasir</span>
              <span className="text-slate-800 dark:text-slate-200">
                {sale.users?.name ?? "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Metode Bayar</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {paymentMethodLabel(sale.payment_method)}
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex justify-between text-sm">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Total Tagihan
              </span>
              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                {formatRupiah(sale.total_price)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Dibayar</span>
              <span className="font-mono tabular-nums">
                {formatRupiah(sale.paid_amount)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Kembalian</span>
              <span className="font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                {formatRupiah(sale.change_amount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
