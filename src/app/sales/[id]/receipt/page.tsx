import Link from "next/link";
import { notFound, forbidden } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatIndoDate,
  formatRupiah,
  paymentMethodLabel,
  warrantyLabel,
} from "@/lib/format";
import { PrintButton } from "@/components/PrintButton";
import type { PaymentMethod } from "@/types/database";

export const metadata = {
  title: "Cetak Struk / Invoice",
};

export const dynamic = "force-dynamic";

export default async function SaleReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ format?: string }>;
}) {
  const user = await requireStaff("admin", "kasir");
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    notFound();
  }

  const sp = await searchParams;
  const format = sp.format === "a5" ? "a5" : "thermal";

  const supabase = await createClient();
  const { data: rawSale, error } = await supabase
    .from("sales")
    .select(
      "id, user_id, invoice_code, customer_name, payment_method, total_price, paid_amount, change_amount, created_at, users(name), sale_details(id, quantity, unit_price, serial_number, subtotal, products(sku, name, warranty_months))",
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
    users: { name: string } | null;
    sale_details: Array<{
      id: number;
      quantity: number;
      unit_price: number;
      serial_number: string | null;
      subtotal: number;
      products: {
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
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <Link
          href={`/sales/${sale.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Detail
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/sales/${sale.id}/receipt?format=thermal`}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              format === "thermal"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Thermal 80mm
          </Link>
          <Link
            href={`/sales/${sale.id}/receipt?format=a5`}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              format === "a5"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Invoice A5
          </Link>
          <PrintButton label="Cetak Sekarang" />
        </div>
      </div>

      {format === "thermal" ? (
        <article className="mx-auto w-[320px] rounded-xl border border-slate-200 bg-white p-5 font-mono text-[12px] leading-relaxed text-black shadow-sm print:w-[80mm] print:rounded-none print:border-0 print:p-2 print:shadow-none">
          <header className="border-b border-dashed border-slate-400 pb-3 text-center">
            <h1 className="text-sm font-bold tracking-wide">TECHSTORE POS</h1>
            <p className="text-[11px]">Pusat Hardware &amp; Rakit PC</p>
            <p className="text-[10px] text-slate-600">
              Jl. Teknologi Raya No. 88 · Telp 021-5550199
            </p>
          </header>

          <section className="space-y-0.5 border-b border-dashed border-slate-400 py-2.5 text-[11px]">
            <div className="flex justify-between">
              <span>No:</span>
              <span className="font-bold">{sale.invoice_code}</span>
            </div>
            <div className="flex justify-between">
              <span>Tgl:</span>
              <span>{formatIndoDate(sale.created_at, true)}</span>
            </div>
            <div className="flex justify-between">
              <span>Kasir:</span>
              <span>{sale.users?.name ?? "-"}</span>
            </div>
            <div className="flex justify-between">
              <span>Plg:</span>
              <span>{sale.customer_name || "Pelanggan Umum"}</span>
            </div>
          </section>

          <section className="space-y-2 border-b border-dashed border-slate-400 py-2.5">
            {sale.sale_details.map((item) => (
              <div key={item.id}>
                <p className="font-semibold">
                  {item.products?.name ?? "Produk"}
                </p>
                <div className="flex justify-between text-[11px]">
                  <span>
                    {item.quantity} x {formatRupiah(item.unit_price, false)}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(item.subtotal, false)}
                  </span>
                </div>
                {item.serial_number && (
                  <p className="text-[10px] text-slate-700">
                    S/N: {item.serial_number}
                  </p>
                )}
              </div>
            ))}
          </section>

          <section className="space-y-1 border-b border-dashed border-slate-400 py-2.5 text-[11px]">
            <div className="flex justify-between text-xs font-bold">
              <span>TOTAL</span>
              <span className="tabular-nums">
                {formatRupiah(sale.total_price)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Bayar ({paymentMethodLabel(sale.payment_method)})</span>
              <span className="tabular-nums">
                {formatRupiah(sale.paid_amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Kembali</span>
              <span className="tabular-nums">
                {formatRupiah(sale.change_amount)}
              </span>
            </div>
          </section>

          <footer className="pt-3 text-center text-[10px] text-slate-600">
            <p>Simpan struk ini sebagai bukti klaim garansi resmi toko.</p>
            <p className="mt-1 font-bold">TERIMA KASIH</p>
          </footer>
        </article>
      ) : (
        <article className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-4 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight">TECHSTORE POS</h1>
              <p className="text-xs text-slate-600">
                Specialist PC Components, Laptop &amp; Peripherals
              </p>
              <p className="text-xs text-slate-500">
                Jl. Teknologi Raya No. 88 · Telp (021) 555-0199
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                INVOICE PENJUALAN &amp; GARANSI
              </p>
              <p className="mt-0.5 font-mono text-base font-bold">
                {sale.invoice_code}
              </p>
              <p className="text-xs text-slate-500">
                {formatIndoDate(sale.created_at, true)}
              </p>
            </div>
          </header>

          <section className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-3.5 text-xs print:border print:border-slate-300 print:bg-white">
            <div>
              <p className="text-slate-500">Pelanggan:</p>
              <p className="font-bold text-slate-900">
                {sale.customer_name || "Pelanggan Umum"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Kasir / Pembayaran:</p>
              <p className="font-semibold text-slate-900">
                {sale.users?.name ?? "-"} ·{" "}
                {paymentMethodLabel(sale.payment_method)}
              </p>
            </div>
          </section>

          <table className="mt-5 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-[11px] font-bold uppercase text-slate-600">
                <th className="py-2 pr-2">SKU</th>
                <th className="py-2 pr-2">Nama Barang &amp; Serial Number</th>
                <th className="py-2 pr-2">Garansi</th>
                <th className="py-2 pr-2 text-center">Qty</th>
                <th className="py-2 pr-2 text-right">Harga</th>
                <th className="py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sale.sale_details.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 pr-2 font-mono text-[11px] text-slate-600">
                    {item.products?.sku ?? "-"}
                  </td>
                  <td className="py-2.5 pr-2">
                    <p className="font-semibold text-slate-900">
                      {item.products?.name ?? "Produk"}
                    </p>
                    {item.serial_number && (
                      <p className="font-mono text-[11px] text-slate-600">
                        S/N: {item.serial_number}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 pr-2 text-slate-600">
                    {warrantyLabel(item.products?.warranty_months ?? 0)}
                  </td>
                  <td className="py-2.5 pr-2 text-center font-mono tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 pr-2 text-right font-mono tabular-nums">
                    {formatRupiah(item.unit_price)}
                  </td>
                  <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                    {formatRupiah(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <section className="mt-5 flex justify-end border-t border-slate-300 pt-4 text-xs">
            <div className="w-60 space-y-1.5">
              <div className="flex justify-between text-sm font-bold">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(sale.total_price)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Dibayar</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(sale.paid_amount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Kembalian</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(sale.change_amount)}
                </span>
              </div>
            </div>
          </section>

          <footer className="mt-8 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
            Ketentuan Garansi: Klaim garansi wajib menyertakan invoice asli,
            segel utuh, dan tidak berlaku akibat kerusakan fisik/kelistrikan.
          </footer>
        </article>
      )}
    </div>
  );
}
