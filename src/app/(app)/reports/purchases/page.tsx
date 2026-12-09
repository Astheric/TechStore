import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatIndoDate,
  formatRupiah,
  getJakartaDateString,
  getJakartaMonthStartString,
} from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";
import { CsvExportButton } from "@/components/CsvExportButton";
import type { Supplier } from "@/types/database";

export const metadata = {
  title: "Laporan Pembelian",
};

export const dynamic = "force-dynamic";

export default async function PurchasesReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    start?: string;
    end?: string;
    supplier?: string;
  }>;
}) {
  await requireStaff("admin", "gudang");
  const sp = await searchParams;

  const startDate = sp.start || getJakartaMonthStartString();
  const endDate = sp.end || getJakartaDateString();
  const supplierFilter = sp.supplier || "all";

  const supabase = await createClient();

  let poQuery = supabase
    .from("purchases")
    .select(
      "id, invoice_number, purchase_date, total_amount, notes, suppliers(id, name), users(name), purchase_details(quantity)",
    )
    .gte("purchase_date", startDate)
    .lte("purchase_date", endDate)
    .order("purchase_date", { ascending: false });

  if (supplierFilter !== "all") {
    const supId = Number(supplierFilter);
    if (Number.isInteger(supId) && supId > 0) {
      poQuery = poQuery.eq("supplier_id", supId);
    }
  }

  const [{ data: rawPos }, { data: rawSuppliers }] = await Promise.all([
    poQuery,
    supabase.from("suppliers").select("*").order("name", { ascending: true }),
  ]);

  type PurchaseReportRow = {
    id: number;
    invoice_number: string;
    purchase_date: string;
    total_amount: number;
    notes: string | null;
    suppliers: { id: number; name: string } | null;
    users: { name: string } | null;
    purchase_details: Array<{ quantity: number }>;
  };

  const pos = (rawPos ?? []) as unknown as PurchaseReportRow[];
  const suppliers = (rawSuppliers ?? []) as Supplier[];

  const rows = pos.map((po) => ({
    ...po,
    units: (po.purchase_details ?? []).reduce((s, d) => s + d.quantity, 0),
  }));

  const totalSpend = rows.reduce(
    (sum, po) => sum + Number(po.total_amount),
    0,
  );
  const totalUnits = rows.reduce((sum, po) => sum + po.units, 0);

  const csvHeaders = [
    "No. Faktur PO",
    "Tanggal",
    "Supplier",
    "Staf Input",
    "Total Unit Masuk",
    "Total Nominal (Rp)",
    "Catatan",
  ];

  const csvRows = rows.map((po) => [
    po.invoice_number,
    formatIndoDate(po.purchase_date),
    po.suppliers?.name ?? "-",
    po.users?.name ?? "-",
    po.units,
    Number(po.total_amount),
    po.notes ?? "",
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Laporan Pembelian &amp; Stok Masuk
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Periode {formatIndoDate(startDate)} s.d. {formatIndoDate(endDate)}
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <PrintButton label="Cetak Laporan" />
          <CsvExportButton
            filename={`laporan-pembelian-${startDate}-sd-${endDate}.csv`}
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
            Supplier
          </label>
          <select
            name="supplier"
            defaultValue={supplierFilter}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="all">Semua Supplier</option>
            {suppliers.map((sup) => (
              <option key={sup.id} value={sup.id}>
                {sup.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Terapkan Filter
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Pengeluaran PO
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatRupiah(totalSpend)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Jumlah Faktur PO
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
            {rows.length} PO
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Barang Masuk
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            +{totalUnits} unit
          </p>
        </div>
      </div>

      <div className="print-reset overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <th className="px-5 py-3.5">No. PO</th>
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-4 py-3.5">Supplier</th>
                <th className="px-4 py-3.5">Staf</th>
                <th className="px-4 py-3.5 text-center">Unit</th>
                <th className="px-5 py-3.5 text-right">Total Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((po) => (
                <tr key={po.id}>
                  <td className="px-5 py-3">
                    <Link
                      href={`/purchases/${po.id}`}
                      className="font-mono text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {po.invoice_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatIndoDate(po.purchase_date)}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {po.suppliers?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {po.users?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-xs font-semibold tabular-nums">
                    +{po.units}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(po.total_amount)}
                  </td>
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada transaksi pembelian pada periode ini.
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
