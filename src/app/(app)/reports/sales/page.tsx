import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatIndoDate,
  formatRupiah,
  getJakartaDateString,
  getJakartaMonthStartString,
  paymentMethodLabel,
} from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";
import { CsvExportButton } from "@/components/CsvExportButton";
import type { PaymentMethod } from "@/types/database";

export const metadata = {
  title: "Laporan Penjualan",
};

export const dynamic = "force-dynamic";

export default async function SalesReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    start?: string;
    end?: string;
    method?: string;
  }>;
}) {
  await requireStaff("admin");
  const sp = await searchParams;

  const startDate = sp.start || getJakartaMonthStartString();
  const endDate = sp.end || getJakartaDateString();
  const methodFilter = sp.method || "all";

  const supabase = await createClient();
  let query = supabase
    .from("sales")
    .select(
      "id, invoice_code, customer_name, payment_method, total_price, created_at, users(name), sale_details(quantity, unit_price, unit_cost, subtotal, products(purchase_price))",
    )
    .gte("created_at", `${startDate}T00:00:00+07:00`)
    .lte("created_at", `${endDate}T23:59:59+07:00`)
    .order("created_at", { ascending: false });

  if (
    methodFilter === "cash" ||
    methodFilter === "transfer" ||
    methodFilter === "qris"
  ) {
    query = query.eq("payment_method", methodFilter);
  }

  const { data: rawSales } = await query;

  type SalesReportRow = {
    id: number;
    invoice_code: string;
    customer_name: string | null;
    payment_method: PaymentMethod;
    total_price: number;
    created_at: string;
    users: { name: string } | null;
    sale_details: Array<{
      quantity: number;
      unit_cost: number | null;
      subtotal: number;
      products: { purchase_price: number } | null;
    }>;
  };

  const sales = (rawSales ?? []) as unknown as SalesReportRow[];

  const enriched = sales.map((s) => {
    const rev = Number(s.total_price);
    let cost = 0;
    let qty = 0;
    for (const d of s.sale_details ?? []) {
      const unitCost = d.unit_cost ?? d.products?.purchase_price ?? 0;
      cost += Number(unitCost) * d.quantity;
      qty += d.quantity;
    }

    return {
      ...s,
      qty,
      cost,
      profit: rev - cost,
    };
  });

  const totalRevenue = enriched.reduce(
    (sum, s) => sum + Number(s.total_price),
    0,
  );
  const totalCogsEstimate = enriched.reduce((sum, s) => sum + s.cost, 0);
  const totalItemsSold = enriched.reduce((sum, s) => sum + s.qty, 0);

  const grossProfit = totalRevenue - totalCogsEstimate;
  const avgOrder = sales.length > 0 ? totalRevenue / sales.length : 0;

  const csvHeaders = [
    "No. Invoice",
    "Tanggal",
    "Pelanggan",
    "Kasir",
    "Metode Pembayaran",
    "Total Unit",
    "Omzet (Rp)",
    "Est. HPP (Rp)",
    "Est. Laba Kotor (Rp)",
  ];

  const csvRows = enriched.map((s) => [
    s.invoice_code,
    formatIndoDate(s.created_at, true),
    s.customer_name || "Pelanggan Umum",
    s.users?.name ?? "-",
    paymentMethodLabel(s.payment_method),
    s.qty,
    Number(s.total_price),
    s.cost,
    s.profit,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Laporan Penjualan &amp; Laba Kotor
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Periode {formatIndoDate(startDate)} s.d. {formatIndoDate(endDate)}
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <PrintButton label="Cetak Laporan" />
          <CsvExportButton
            filename={`laporan-penjualan-${startDate}-sd-${endDate}.csv`}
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
            Dari Tanggal
          </label>
          <input
            type="date"
            name="start"
            defaultValue={startDate}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Sampai Tanggal
          </label>
          <input
            type="date"
            name="end"
            defaultValue={endDate}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Metode Pembayaran
          </label>
          <select
            name="method"
            defaultValue={methodFilter}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="all">Semua Metode</option>
            <option value="cash">Tunai (Cash)</option>
            <option value="transfer">Transfer Bank</option>
            <option value="qris">QRIS</option>
          </select>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Terapkan Filter
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Omzet Penjualan
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatRupiah(totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Estimasi Laba Kotor
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatRupiah(grossProfit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Transaksi &amp; Unit
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {sales.length} Struk
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {totalItemsSold} unit barang terjual
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Rata-Rata Per Transaksi
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
            {formatRupiah(avgOrder)}
          </p>
        </div>
      </div>

      <div className="print-reset overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <th className="px-5 py-3.5">Invoice</th>
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-4 py-3.5">Pelanggan / Kasir</th>
                <th className="px-4 py-3.5">Metode</th>
                <th className="px-4 py-3.5 text-center">Unit</th>
                <th className="px-4 py-3.5 text-right">Omzet</th>
                <th className="px-5 py-3.5 text-right">Est. Laba</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {enriched.map((sale) => (
                <tr key={sale.id}>
                  <td className="px-5 py-3">
                    <Link
                      href={`/sales/${sale.id}`}
                      className="font-mono text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {sale.invoice_code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {formatIndoDate(sale.created_at, true)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-slate-900 dark:text-white">
                      {sale.customer_name || "Pelanggan Umum"}
                    </p>
                    <p className="text-slate-400">
                      Kasir: {sale.users?.name ?? "-"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {paymentMethodLabel(sale.payment_method)}
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-xs tabular-nums">
                    {sale.qty}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(sale.total_price)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatRupiah(sale.profit)}
                  </td>
                </tr>
              ))}

              {enriched.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada transaksi penjualan pada rentang tanggal ini.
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
