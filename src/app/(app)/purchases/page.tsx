import Link from "next/link";
import { Plus, Eye } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatIndoDate, formatRupiah } from "@/lib/format";

export const metadata = {
  title: "Pembelian & Stok Masuk",
};

export const dynamic = "force-dynamic";

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireStaff("admin", "gudang");
  const sp = await searchParams;
  const search = (sp.q ?? "").trim().toLowerCase();

  const supabase = await createClient();
  const { data: rawPurchases } = await supabase
    .from("purchases")
    .select(
      "id, invoice_number, purchase_date, total_amount, notes, created_at, suppliers(name), users(name), purchase_details(quantity)",
    )
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false });

  type PurchaseRow = {
    id: number;
    invoice_number: string;
    purchase_date: string;
    total_amount: number;
    notes: string | null;
    suppliers: { name: string } | null;
    users: { name: string } | null;
    purchase_details: Array<{ quantity: number }>;
  };

  const rows = ((rawPurchases ?? []) as unknown as PurchaseRow[]).filter(
    (po) => {
      if (!search) return true;
      return (
        po.invoice_number.toLowerCase().includes(search) ||
        (po.suppliers?.name ?? "").toLowerCase().includes(search) ||
        (po.notes ?? "").toLowerCase().includes(search)
      );
    },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Transaksi Pembelian (Stok Masuk)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Catatan penerimaan barang dari distributor dan penambahan stok
            gudang.
          </p>
        </div>
        <Link
          href="/purchases/create"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Catat Pembelian (PO)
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
          placeholder="Cari nomor faktur PO atau nama supplier..."
          className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
        >
          Cari
        </button>
        {sp.q && (
          <Link
            href="/purchases"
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
                <th className="px-5 py-3.5">No. Faktur PO</th>
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-4 py-3.5">Supplier</th>
                <th className="px-4 py-3.5">Staf Input</th>
                <th className="px-4 py-3.5 text-center">Total Qty</th>
                <th className="px-4 py-3.5 text-right">Total Nominal</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((po) => {
                const totalQty = (po.purchase_details ?? []).reduce(
                  (sum, d) => sum + d.quantity,
                  0,
                );
                return (
                  <tr
                    key={po.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/purchases/${po.id}`}
                        className="font-mono text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {po.invoice_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {formatIndoDate(po.purchase_date)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                      {po.suppliers?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {po.users?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold tabular-nums">
                      +{totalQty} unit
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatRupiah(po.total_amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/purchases/${po.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail PO
                      </Link>
                    </td>
                  </tr>
                );
              })}

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Belum ada transaksi pembelian yang tercatat.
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
