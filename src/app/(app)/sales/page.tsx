import Link from "next/link";
import { Eye, Printer, ShoppingCart } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatIndoDate,
  formatRupiah,
  paymentMethodLabel,
} from "@/lib/format";
import type { PaymentMethod } from "@/types/database";

export const metadata = {
  title: "Riwayat Penjualan",
};

export const dynamic = "force-dynamic";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; method?: string }>;
}) {
  const user = await requireStaff("admin", "kasir");
  const sp = await searchParams;
  const search = (sp.q ?? "").trim().toLowerCase();
  const methodFilter = sp.method ?? "all";

  const supabase = await createClient();
  let query = supabase
    .from("sales")
    .select(
      "id, user_id, invoice_code, customer_name, payment_method, total_price, paid_amount, change_amount, created_at, users(name), sale_details(quantity)",
    )
    .order("created_at", { ascending: false });

  if (user.role === "kasir") {
    query = query.eq("user_id", user.id);
  }

  if (
    methodFilter === "cash" ||
    methodFilter === "transfer" ||
    methodFilter === "qris"
  ) {
    query = query.eq("payment_method", methodFilter);
  }

  const { data: rawSales } = await query;

  type SaleRow = {
    id: number;
    invoice_code: string;
    customer_name: string | null;
    payment_method: PaymentMethod;
    total_price: number;
    created_at: string;
    users: { name: string } | null;
    sale_details: Array<{ quantity: number }>;
  };

  const sales = ((rawSales ?? []) as unknown as SaleRow[]).filter((sale) => {
    if (!search) return true;
    return (
      sale.invoice_code.toLowerCase().includes(search) ||
      (sale.customer_name ?? "").toLowerCase().includes(search) ||
      (sale.users?.name ?? "").toLowerCase().includes(search)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Riwayat Transaksi Penjualan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {user.role === "kasir"
              ? "Menampilkan daftar struk transaksi yang Anda layani."
              : "Daftar seluruh transaksi penjualan toko dari semua kasir."}
          </p>
        </div>

        <Link
          href="/pos"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <ShoppingCart className="h-4 w-4" />
          Transaksi POS Baru
        </Link>
      </div>

      <form
        method="GET"
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <input
          type="text"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Cari nomor invoice atau nama pelanggan..."
          className="w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <select
          name="method"
          defaultValue={methodFilter}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="all">Semua Metode Bayar</option>
          <option value="cash">Tunai (Cash)</option>
          <option value="transfer">Transfer Bank</option>
          <option value="qris">QRIS</option>
        </select>

        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
        >
          Filter
        </button>

        {(sp.q || methodFilter !== "all") && (
          <Link
            href="/sales"
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
          >
            Reset
          </Link>
        )}
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <th className="px-5 py-3.5">No. Invoice</th>
                <th className="px-4 py-3.5">Waktu Transaksi</th>
                <th className="px-4 py-3.5">Pelanggan</th>
                <th className="px-4 py-3.5">Kasir</th>
                <th className="px-4 py-3.5">Metode</th>
                <th className="px-4 py-3.5 text-center">Qty</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sales.map((sale) => {
                const totalQty = (sale.sale_details ?? []).reduce(
                  (sum, d) => sum + d.quantity,
                  0,
                );

                return (
                  <tr
                    key={sale.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="font-mono text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {sale.invoice_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatIndoDate(sale.created_at, true)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                      {sale.customer_name || "Pelanggan Umum"}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {sale.users?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {paymentMethodLabel(sale.payment_method)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-xs tabular-nums">
                      {totalQty}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatRupiah(sale.total_price)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/sales/${sale.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </Link>
                        <Link
                          href={`/sales/${sale.id}/receipt?format=thermal`}
                          target="_blank"
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Struk
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {sales.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Tidak ada transaksi penjualan yang ditemukan.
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
