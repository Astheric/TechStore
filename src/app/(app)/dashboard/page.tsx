import Link from "next/link";
import {
  TrendingUp,
  Wallet,
  Package,
  AlertTriangle,
  ShoppingCart,
  PackagePlus,
  Receipt,
  ArrowRight,
  Truck,
  Banknote,
  CreditCard,
  QrCode,
} from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  LOW_STOCK_THRESHOLD,
  formatIndoDate,
  formatRupiah,
  getJakartaDateString,
  getJakartaMonthStartString,
  paymentMethodLabel,
} from "@/lib/format";
import { StockBadge } from "@/components/StockBadge";
import { RevenueChart, type DailyRevenuePoint } from "@/components/RevenueChart";
import type { PaymentMethod } from "@/types/database";

export const metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

function shiftJakartaDate(baseDateStr: string, offsetDays: number): string {
  const [y, m, d] = baseDateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

function shortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(dt);
}

function toJakartaDateKey(isoTimestamp: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoTimestamp));
}

export default async function DashboardPage() {
  const user = await requireStaff();
  const supabase = await createClient();

  const todayStr = getJakartaDateString();
  const monthStartStr = getJakartaMonthStartString();
  const sevenDaysAgoStr = shiftJakartaDate(todayStr, -6);

  const monthStartIso = `${monthStartStr}T00:00:00+07:00`;
  const sevenDaysAgoIso = `${sevenDaysAgoStr}T00:00:00+07:00`;

  const productFields =
    user.role === "kasir"
      ? "id, sku, name, stock, selling_price, categories(name)"
      : "id, sku, name, stock, purchase_price, selling_price, categories(name)";

  const { data: rawProducts } = await supabase
    .from("products")
    .select(productFields)
    .order("stock", { ascending: true });

  const products = (rawProducts ?? []) as unknown as Array<{
    id: number;
    sku: string;
    name: string;
    stock: number;
    purchase_price?: number;
    selling_price: number;
    categories: { name: string } | null;
  }>;

  const lowStockProducts = products.filter(
    (p) => p.stock <= LOW_STOCK_THRESHOLD,
  );
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const totalStockUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const inventoryValuation =
    user.role !== "kasir"
      ? products.reduce(
          (sum, p) => sum + p.stock * Number(p.purchase_price ?? 0),
          0,
        )
      : 0;

  // =========================================================================
  // ROLE: GUDANG DASHBOARD
  // =========================================================================
  if (user.role === "gudang") {
    const [
      { data: monthPurchases },
      { count: supplierCount },
      { data: recentPurchases },
    ] = await Promise.all([
      supabase
        .from("purchases")
        .select("id, total_amount")
        .gte("purchase_date", monthStartStr),
      supabase.from("suppliers").select("id", { count: "exact", head: true }),
      supabase
        .from("purchases")
        .select(
          "id, invoice_number, purchase_date, total_amount, suppliers(name)",
        )
        .order("purchase_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    const monthPurchaseTotal = (monthPurchases ?? []).reduce(
      (sum, row) => sum + Number(row.total_amount ?? 0),
      0,
    );

    const typedRecentPurchases = (recentPurchases ?? []) as unknown as Array<{
      id: number;
      invoice_number: string;
      purchase_date: string;
      total_amount: number;
      suppliers: { name: string } | null;
    }>;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Dashboard Gudang
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pantau ketersediaan stok hardware, peringatan stok menipis, dan
              pengadaan barang.
            </p>
          </div>
          <Link
            href="/purchases/create"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <PackagePlus className="h-4 w-4" />
            Catat Pembelian (PO)
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total SKU Produk
              </p>
              <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {products.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {totalStockUnits} total unit fisik di gudang
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-xs dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Stok Menipis (&le; 5)
              </p>
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-300">
              {lowStockProducts.length}
            </p>
            <p className="mt-1 text-xs text-amber-700/80 dark:text-amber-400/80 tabular-nums">
              {outOfStockCount} SKU berstatus stok habis (0)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pembelian Bulan Ini
              </p>
              <PackagePlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {formatRupiah(monthPurchaseTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {(monthPurchases ?? []).length} faktur pembelian masuk
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Valuasi Modal Stok
              </p>
              <Truck className="h-4 w-4 text-slate-500" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {formatRupiah(inventoryValuation)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {supplierCount ?? 0} supplier terdaftar
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Peringatan Stok Menipis (&le; {LOW_STOCK_THRESHOLD} Unit)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prioritaskan pengadaan ulang untuk produk berikut
                </p>
              </div>
              <Link
                href="/products?low_stock=1"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                Semua Produk
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {lowStockProducts.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                Semua stok hardware berada di level aman (&gt;{" "}
                {LOW_STOCK_THRESHOLD} unit).
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                      <th className="pb-2.5 pr-3">Produk</th>
                      <th className="pb-2.5 pr-3">Kategori</th>
                      <th className="pb-2.5 pr-3">Status Stok</th>
                      <th className="pb-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lowStockProducts.slice(0, 8).map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3">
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
                        <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-400">
                          {p.categories?.name ?? "-"}
                        </td>
                        <td className="py-2.5 pr-3">
                          <StockBadge stock={p.stock} />
                        </td>
                        <td className="py-2.5 text-right">
                          <Link
                            href={`/purchases/create?product_id=${p.id}`}
                            className="inline-flex rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Restock PO
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Pembelian Terbaru
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Riwayat Purchase Order masuk terakhir
                </p>
              </div>
              <Link
                href="/purchases"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                Lihat Semua
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {typedRecentPurchases.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                Belum ada riwayat pembelian.
              </p>
            ) : (
              <div className="space-y-3">
                {typedRecentPurchases.map((po) => (
                  <Link
                    key={po.id}
                    href={`/purchases/${po.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 transition hover:border-blue-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-blue-900 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {po.invoice_number}
                      </p>
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {po.suppliers?.name ?? "Supplier"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatIndoDate(po.purchase_date)}
                      </p>
                    </div>
                    <p className="ml-3 shrink-0 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatRupiah(po.total_amount)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ROLE: KASIR DASHBOARD
  // =========================================================================
  if (user.role === "kasir") {
    const { data: myMonthSales } = await supabase
      .from("sales")
      .select(
        "id, invoice_code, customer_name, payment_method, total_price, created_at",
      )
      .eq("user_id", user.id)
      .gte("created_at", monthStartIso)
      .order("created_at", { ascending: false });

    const typedMySales = (myMonthSales ?? []) as Array<{
      id: number;
      invoice_code: string;
      customer_name: string | null;
      payment_method: PaymentMethod;
      total_price: number;
      created_at: string;
    }>;

    const myTodaySales = typedMySales.filter(
      (s) => toJakartaDateKey(s.created_at) === todayStr,
    );
    const todayTotal = myTodaySales.reduce(
      (sum, s) => sum + Number(s.total_price),
      0,
    );
    const monthTotal = typedMySales.reduce(
      (sum, s) => sum + Number(s.total_price),
      0,
    );

    const paymentBreakdown: Record<PaymentMethod, number> = {
      cash: 0,
      transfer: 0,
      qris: 0,
    };
    for (const s of myTodaySales) {
      paymentBreakdown[s.payment_method] =
        (paymentBreakdown[s.payment_method] ?? 0) + Number(s.total_price);
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Halo, {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ringkasan shift kasir Anda dan status ketersediaan stok toko.
            </p>
          </div>
          <Link
            href="/pos"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <ShoppingCart className="h-4 w-4" />
            Buka Terminal Kasir (POS)
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Penjualan Saya Hari Ini
              </p>
              <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {formatRupiah(todayTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {myTodaySales.length} transaksi dicetak hari ini
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Omzet Saya Bulan Ini
              </p>
              <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {formatRupiah(monthTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {typedMySales.length} transaksi bulan ini
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Produk Siap Jual
              </p>
              <Package className="h-4 w-4 text-slate-500" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {products.length - outOfStockCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Dari {products.length} total SKU di katalog
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-xs dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Stok Menipis (&le; 5)
              </p>
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-300">
              {lowStockProducts.length}
            </p>
            <p className="mt-1 text-xs text-amber-700/80 dark:text-amber-400/80">
              Informasikan ke Gudang jika habis
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Transaksi Saya Terbaru
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Menampilkan transaksi yang Anda proses sendiri
                </p>
              </div>
              <Link
                href="/sales"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                Riwayat Lengkap
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {typedMySales.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-8 text-center dark:bg-slate-800/50">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Belum ada transaksi bulan ini.
                </p>
                <Link
                  href="/pos"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Mulai Transaksi di POS
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                      <th className="pb-2.5 pr-3">Invoice</th>
                      <th className="pb-2.5 pr-3">Pelanggan</th>
                      <th className="pb-2.5 pr-3">Metode</th>
                      <th className="pb-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {typedMySales.slice(0, 7).map((sale) => (
                      <tr key={sale.id}>
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/sales/${sale.id}`}
                            className="font-mono text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                          >
                            {sale.invoice_code}
                          </Link>
                          <p className="text-[11px] text-slate-400">
                            {formatIndoDate(sale.created_at, true)}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
                          {sale.customer_name || "Pelanggan Umum"}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500 dark:text-slate-400">
                          {paymentMethodLabel(sale.payment_method)}
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                          {formatRupiah(sale.total_price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Metode Pembayaran Hari Ini
              </h2>
              <div className="mt-4 space-y-3">
                {(["cash", "transfer", "qris"] as PaymentMethod[]).map(
                  (method) => (
                    <div
                      key={method}
                      className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 dark:border-slate-800"
                    >
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {paymentMethodLabel(method)}
                      </span>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                        {formatRupiah(paymentBreakdown[method])}
                      </span>
                    </div>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Info Stok Menipis
              </h2>
              <div className="mt-3 space-y-2.5">
                {lowStockProducts.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {p.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {formatRupiah(p.selling_price)}
                      </p>
                    </div>
                    <StockBadge stock={p.stock} />
                  </div>
                ))}
                {lowStockProducts.length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Semua stok aman.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ROLE: ADMIN DASHBOARD
  // =========================================================================
  const queryStartIso =
    sevenDaysAgoIso < monthStartIso ? sevenDaysAgoIso : monthStartIso;

  const [{ data: salesWindow }, { data: monthPurchases }, { data: recentSales }] =
    await Promise.all([
      supabase
        .from("sales")
        .select(
          "id, invoice_code, customer_name, payment_method, total_price, created_at, sale_details(quantity, subtotal, unit_price, unit_cost, products(purchase_price))",
        )
        .gte("created_at", queryStartIso)
        .order("created_at", { ascending: false }),
      supabase
        .from("purchases")
        .select("id, total_amount")
        .gte("purchase_date", monthStartStr),
      supabase
        .from("sales")
        .select(
          "id, invoice_code, customer_name, payment_method, total_price, created_at, users(name)",
        )
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  type AdminSaleRow = {
    id: number;
    invoice_code: string;
    customer_name: string | null;
    payment_method: PaymentMethod;
    total_price: number;
    created_at: string;
    sale_details: Array<{
      quantity: number;
      subtotal: number;
      unit_price: number;
      unit_cost: number | null;
      products: { purchase_price: number } | null;
    }>;
  };

  const typedSalesWindow = (salesWindow ?? []) as unknown as AdminSaleRow[];

  const todaySales = typedSalesWindow.filter(
    (s) => toJakartaDateKey(s.created_at) === todayStr,
  );
  const monthSales = typedSalesWindow.filter(
    (s) => toJakartaDateKey(s.created_at) >= monthStartStr,
  );

  const todayRevenue = todaySales.reduce(
    (sum, s) => sum + Number(s.total_price),
    0,
  );
  const monthRevenue = monthSales.reduce(
    (sum, s) => sum + Number(s.total_price),
    0,
  );

  let monthCostEstimate = 0;
  const monthPaymentMix: Record<PaymentMethod, number> = {
    cash: 0,
    transfer: 0,
    qris: 0,
  };
  for (const s of monthSales) {
    monthPaymentMix[s.payment_method] =
      (monthPaymentMix[s.payment_method] ?? 0) + Number(s.total_price);
    for (const d of s.sale_details ?? []) {
      const unitCost = d.unit_cost ?? d.products?.purchase_price ?? 0;
      monthCostEstimate += Number(unitCost) * d.quantity;
    }
  }
  const monthEstimatedProfit = monthRevenue - monthCostEstimate;

  const monthPurchaseTotal = (monthPurchases ?? []).reduce(
    (sum, p) => sum + Number(p.total_amount ?? 0),
    0,
  );

  const last7Days: DailyRevenuePoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = shiftJakartaDate(todayStr, offset);
    const matching = typedSalesWindow.filter(
      (s) => toJakartaDateKey(s.created_at) === dateKey,
    );
    last7Days.push({
      date: dateKey,
      label: shortDayLabel(dateKey),
      revenue: matching.reduce((sum, s) => sum + Number(s.total_price), 0),
      transactions: matching.length,
    });
  }

  const typedRecentSales = (recentSales ?? []) as unknown as Array<{
    id: number;
    invoice_code: string;
    customer_name: string | null;
    payment_method: PaymentMethod;
    total_price: number;
    created_at: string;
    users: { name: string } | null;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard Eksekutif
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ringkasan performa penjualan, valuasi inventaris, dan stok kritis
            TechStore POS.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/purchases/create"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <PackagePlus className="h-4 w-4" />
            Stok Masuk (PO)
          </Link>
          <Link
            href="/pos"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <ShoppingCart className="h-4 w-4" />
            Buka Kasir (POS)
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Omzet Hari Ini
            </p>
            <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatRupiah(todayRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todaySales.length} transaksi hari ini
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Omzet &amp; Laba Kotor Bulan Ini
            </p>
            <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatRupiah(monthRevenue)}
          </p>
          <p className="mt-1 font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
            Est. Laba: {formatRupiah(monthEstimatedProfit)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Valuasi Inventaris &amp; PO
            </p>
            <Package className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatRupiah(inventoryValuation)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {totalStockUnits} unit ({products.length} SKU) · PO:{" "}
            {formatRupiah(monthPurchaseTotal)}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-xs ${
            lowStockProducts.length > 0
              ? "border-amber-200 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20"
              : "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Peringatan Stok (&le; 5)
            </p>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-300">
            {lowStockProducts.length} SKU
          </p>
          <p className="mt-1 text-xs text-amber-700/80 dark:text-amber-400/80 tabular-nums">
            {outOfStockCount} produk stok habis (0 unit)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RevenueChart data={last7Days} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Komposisi Pembayaran Bulan Ini
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribusi omzet berdasarkan kanal bayar
          </p>

          <div className="mt-5 space-y-4">
            {(
              [
                { key: "cash", label: "Tunai (Cash)", icon: Banknote },
                {
                  key: "transfer",
                  label: "Transfer Bank",
                  icon: CreditCard,
                },
                { key: "qris", label: "QRIS", icon: QrCode },
              ] as const
            ).map(({ key, label, icon: Icon }) => {
              const amount = monthPaymentMix[key];
              const pct =
                monthRevenue > 0
                  ? Math.round((amount / monthRevenue) * 100)
                  : 0;

              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                      <Icon className="h-3.5 w-3.5 text-slate-400" />
                      {label}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatRupiah(amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Low Stock Alert (Stok &le; {LOW_STOCK_THRESHOLD})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Produk yang perlu segera di-restock
              </p>
            </div>
            <Link
              href="/products?low_stock=1"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Kelola Produk
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
              Tidak ada produk dengan stok menipis.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {lowStockProducts.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <div className="min-w-0 pr-3">
                    <Link
                      href={`/products/${p.id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                    >
                      {p.name}
                    </Link>
                    <p className="font-mono text-[11px] text-slate-400">
                      {p.sku} · {p.categories?.name ?? "-"}
                    </p>
                  </div>
                  <StockBadge stock={p.stock} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Transaksi Penjualan Terbaru
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                6 struk terakhir yang masuk dari terminal kasir
              </p>
            </div>
            <Link
              href="/sales"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Semua Penjualan
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {typedRecentSales.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
              Belum ada transaksi penjualan.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {typedRecentSales.map((sale) => (
                <Link
                  key={sale.id}
                  href={`/sales/${sale.id}`}
                  className="flex items-center justify-between py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {sale.invoice_code}
                    </p>
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {sale.customer_name || "Pelanggan Umum"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Kasir: {sale.users?.name ?? "-"} ·{" "}
                      {formatIndoDate(sale.created_at, true)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatRupiah(sale.total_price)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {paymentMethodLabel(sale.payment_method)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
