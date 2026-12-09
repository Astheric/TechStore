"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Banknote,
  CreditCard,
  QrCode,
  CheckCircle2,
  Printer,
  FileText,
  AlertCircle,
  Loader2,
  Barcode,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  LOW_STOCK_THRESHOLD,
  formatIndoDate,
  formatRupiah,
  paymentMethodLabel,
  warrantyLabel,
} from "@/lib/format";
import { ProductThumbnail } from "@/components/ProductThumbnail";
import type { Category, PaymentMethod } from "@/types/database";

export interface PosProduct {
  id: number;
  sku: string;
  name: string;
  category_id: number;
  category_name: string;
  brand: string;
  selling_price: number;
  stock: number;
  warranty_months: number;
  image: string | null;
}

interface CartItem {
  product_id: number;
  sku: string;
  name: string;
  selling_price: number;
  max_stock: number;
  quantity: number;
  serial_number: string;
}

interface ReceiptResult {
  id: number;
  invoice_code: string;
  customer_name: string;
  cashier_name: string;
  payment_method: PaymentMethod;
  total_price: number;
  paid_amount: number;
  change_amount: number;
  created_at: string;
  updated_stocks?: Record<string, number>;
}

interface PosTerminalProps {
  initialProducts: PosProduct[];
  categories: Category[];
  cashierName: string;
}

export function PosTerminal({
  initialProducts,
  categories,
  cashierName,
}: PosTerminalProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<PosProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | "all">(
    "all",
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [paidInput, setPaidInput] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptResult | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key === "/" &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        )
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const cartQtyMap = new Map(cart.map((c) => [c.product_id, c.quantity]));

  const addToCart = (product: PosProduct) => {
    setError(null);
    if (product.stock <= 0) {
      setError(`Stok "${product.name}" sedang habis.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          setError(
            `Maksimal stok tersedia untuk "${product.name}" hanya ${product.stock} unit.`,
          );
          return prev;
        }
        return prev.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1, max_stock: product.stock }
            : item,
        );
      }

      return [
        ...prev,
        {
          product_id: product.id,
          sku: product.sku,
          name: product.name,
          selling_price: Number(product.selling_price),
          max_stock: product.stock,
          quantity: 1,
          serial_number: "",
        },
      ];
    });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const q = search.trim().toLowerCase();
    if (!q) return;

    const exactSku = products.find((p) => p.sku.toLowerCase() === q);
    if (exactSku) {
      e.preventDefault();
      addToCart(exactSku);
      setSearch("");
    }
  };

  const updateCartQty = (productId: number, delta: number) => {
    setError(null);
    setCart((prev) =>
      prev.flatMap((item) => {
        if (item.product_id !== productId) return [item];
        const nextQty = item.quantity + delta;
        if (nextQty <= 0) return [];
        if (nextQty > item.max_stock) {
          setError(
            `Stok maksimal untuk "${item.name}" hanya ${item.max_stock} unit.`,
          );
          return [item];
        }
        return [{ ...item, quantity: nextQty }];
      }),
    );
  };

  const updateSerialNumber = (productId: number, sn: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product_id === productId ? { ...item, serial_number: sn } : item,
      ),
    );
  };

  const removeCartItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName("");
    setPaidInput("");
    setError(null);
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + item.quantity * item.selling_price,
    0,
  );

  const numericPaid =
    paymentMethod === "cash"
      ? Math.max(0, Number(paidInput) || 0)
      : totalPrice;

  const changeAmount = numericPaid - totalPrice;
  const canCheckout =
    cart.length > 0 &&
    !submitting &&
    (paymentMethod !== "cash" || numericPaid >= totalPrice);

  const handleAddCashDenomination = (delta: number) => {
    const current = Number(paidInput) || 0;
    setPaidInput(String(current + delta));
  };

  const handleCheckout = async () => {
    if (!canCheckout) return;
    setError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "create_sale_transaction",
        {
          p_customer_name: customerName.trim() || "Pelanggan Umum",
          p_payment_method: paymentMethod,
          p_paid_amount: numericPaid,
          p_items: cart.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            serial_number: item.serial_number.trim() || null,
          })),
        },
      );

      if (rpcError || !data) {
        setError(rpcError?.message || "Transaksi gagal diproses.");
        setSubmitting(false);
        return;
      }

      const result = data as ReceiptResult;

      if (result.updated_stocks && typeof result.updated_stocks === "object") {
        const stockMap = result.updated_stocks;
        setProducts((prev) =>
          prev.map((p) => {
            const nextStock = stockMap[String(p.id)];
            return typeof nextStock === "number" ? { ...p, stock: nextStock } : p;
          }),
        );
      }

      setReceipt(result);
      clearCart();
    } catch {
      setError("Terjadi gangguan jaringan saat memproses transaksi kasir.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== "all" && p.category_id !== selectedCategory) {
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

  return (
    <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-5.5rem)] lg:grid-cols-12">
      {/* LEFT PANEL (65%): Search + Categories + Hardware Grid */}
      <div className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Scan Barcode SKU lalu Enter, atau cari nama / merek hardware... (F2)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-20 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-400 sm:inline-flex dark:border-slate-700 dark:bg-slate-800">
                <Barcode className="h-3 w-3" />
                F2
              </span>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === "all"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              Semua ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat.id
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filteredProducts.length === 0 ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400">
              <ShoppingBag className="mb-2 h-10 w-10 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-medium">
                Produk tidak ditemukan di katalog.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((p) => {
                const inCart = cartQtyMap.get(p.id) ?? 0;
                const isOut = p.stock <= 0;
                const isLow = p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD;

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => addToCart(p)}
                    className={`group relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                      isOut
                        ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-55 dark:border-slate-800 dark:bg-slate-900/40"
                        : inCart > 0
                          ? "border-blue-500 bg-blue-50/40 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/20"
                          : "border-slate-200 bg-white hover:border-blue-400 hover:shadow-xs dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-blue-600"
                    }`}
                  >
                    {inCart > 0 && (
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-blue-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                        {inCart}x
                      </span>
                    )}

                    <div className="flex items-start gap-3">
                      <ProductThumbnail src={p.image} alt={p.name} size="sm" />
                      <div className="min-w-0 flex-1 pr-6">
                        <p className="truncate font-mono text-[11px] text-slate-400">
                          {p.sku}
                        </p>
                        <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900 dark:text-white">
                          {p.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {p.category_name} · {warrantyLabel(p.warranty_months)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <span className="font-mono text-sm font-bold text-blue-600 tabular-nums dark:text-blue-400">
                        {formatRupiah(p.selling_price)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                          isOut
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : isLow
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        }`}
                      >
                        {isOut ? "Habis" : `Stok ${p.stock}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL (35%): Cart + Serial Numbers + Payment Checkout */}
      <div className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Keranjang Transaksi ({totalItems})
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Kasir aktif: {cashierName}
            </p>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Kosongkan
            </button>
          )}
        </div>

        <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nama Pelanggan (opsional, default: Pelanggan Umum)"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        {error && (
          <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="flex h-full min-h-[160px] flex-col items-center justify-center text-center text-slate-400">
              <ShoppingBag className="mb-2 h-8 w-8 opacity-40" />
              <p className="text-xs font-medium">Keranjang masih kosong</p>
              <p className="mt-0.5 text-[11px]">
                Klik kartu produk atau scan SKU di sebelah kiri
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product_id}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatRupiah(item.selling_price)} / unit
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartItem(item.product_id)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    title="Hapus item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.product_id, -1)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[2rem] text-center font-mono text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.product_id, 1)}
                      disabled={item.quantity >= item.max_stock}
                      className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-30 dark:text-slate-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatRupiah(item.quantity * item.selling_price)}
                  </p>
                </div>

                <input
                  type="text"
                  value={item.serial_number}
                  onChange={(e) =>
                    updateSerialNumber(item.product_id, e.target.value)
                  }
                  placeholder="Serial Number / S/N garansi (opsional)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                />
              </div>
            ))
          )}
        </div>

        <div className="space-y-3 border-t border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "cash", label: "Tunai", icon: Banknote },
                { id: "transfer", label: "Transfer", icon: CreditCard },
                { id: "qris", label: "QRIS", icon: QrCode },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPaymentMethod(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                  paymentMethod === id
                    ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {paymentMethod === "cash" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Uang Diterima
                </label>
                <input
                  type="number"
                  min={0}
                  value={paidInput}
                  onChange={(e) => setPaidInput(e.target.value)}
                  placeholder={String(totalPrice)}
                  className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm font-bold text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaidInput(String(totalPrice))}
                  className="rounded-lg border border-slate-200 bg-white py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Pas
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCashDenomination(50000)}
                  className="rounded-lg border border-slate-200 bg-white py-1 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  +50rb
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCashDenomination(100000)}
                  className="rounded-lg border border-slate-200 bg-white py-1 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  +100rb
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCashDenomination(500000)}
                  className="rounded-lg border border-slate-200 bg-white py-1 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  +500rb
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Total Tagihan
              </span>
              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                {formatRupiah(totalPrice)}
              </span>
            </div>

            {paymentMethod === "cash" && cart.length > 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Kembalian</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    changeAmount >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {changeAmount >= 0
                    ? formatRupiah(changeAmount)
                    : `Kurang ${formatRupiah(Math.abs(changeAmount))}`}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!canCheckout}
            onClick={handleCheckout}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Memproses Transaksi..." : "Proses Pembayaran"}
          </button>
        </div>
      </div>

      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Transaksi Berhasil!
                  </h3>
                  <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {receipt.invoice_code}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  searchInputRef.current?.focus();
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/60">
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatIndoDate(receipt.created_at, true)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pelanggan</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {receipt.customer_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Bayar</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {paymentMethodLabel(receipt.payment_method)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 dark:border-slate-700">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Total Tagihan
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatRupiah(receipt.total_price)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dibayar</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(receipt.paid_amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kembalian</span>
                <span className="font-mono font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  {formatRupiah(receipt.change_amount)}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                href={`/sales/${receipt.id}/receipt?format=thermal`}
                target="_blank"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Printer className="h-3.5 w-3.5" />
                Struk Thermal 80mm
              </Link>
              <Link
                href={`/sales/${receipt.id}/receipt?format=a5`}
                target="_blank"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <FileText className="h-3.5 w-3.5" />
                Invoice A5
              </Link>
            </div>

            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                searchInputRef.current?.focus();
              }}
              className="mt-3 w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              Transaksi Baru
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
