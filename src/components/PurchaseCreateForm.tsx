"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/format";
import type { Supplier } from "@/types/database";

export interface PurchaseProductOption {
  id: number;
  sku: string;
  name: string;
  purchase_price: number;
  stock: number;
}

interface PurchaseLine {
  key: string;
  product_id: number;
  quantity: number;
  unit_cost: number;
}

interface PurchaseCreateFormProps {
  suppliers: Supplier[];
  products: PurchaseProductOption[];
  todayDate: string;
  preselectedProductId?: number;
}

export function PurchaseCreateForm({
  suppliers,
  products,
  todayDate,
  preselectedProductId,
}: PurchaseCreateFormProps) {
  const router = useRouter();

  const initialProduct =
    products.find((p) => p.id === preselectedProductId) ?? products[0];

  const [supplierId, setSupplierId] = useState<number>(suppliers[0]?.id ?? 0);
  const [purchaseDate, setPurchaseDate] = useState(todayDate);
  const [notes, setNotes] = useState("");
  const [updatePurchasePrice, setUpdatePurchasePrice] = useState(true);
  const [lines, setLines] = useState<PurchaseLine[]>(() =>
    initialProduct
      ? [
          {
            key: "row-1",
            product_id: initialProduct.id,
            quantity: 1,
            unit_cost: Number(initialProduct.purchase_price),
          },
        ]
      : [],
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productMap = new Map(products.map((p) => [p.id, p]));

  const addLine = () => {
    const fallback = products[0];
    if (!fallback) return;
    setLines((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        product_id: fallback.id,
        quantity: 1,
        unit_cost: Number(fallback.purchase_price),
      },
    ]);
  };

  const removeLine = (key: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((item) => item.key !== key));
  };

  const handleProductChange = (key: string, productId: number) => {
    const chosen = productMap.get(productId);
    setLines((prev) =>
      prev.map((item) =>
        item.key === key
          ? {
              ...item,
              product_id: productId,
              unit_cost: chosen ? Number(chosen.purchase_price) : item.unit_cost,
            }
          : item,
      ),
    );
  };

  const handleQtyChange = (key: string, val: string) => {
    const num = Math.max(1, Math.floor(Number(val) || 1));
    setLines((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: num } : item)),
    );
  };

  const handleCostChange = (key: string, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    setLines((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, unit_cost: num } : item,
      ),
    );
  };

  const grandTotal = lines.reduce(
    (sum, line) => sum + line.quantity * line.unit_cost,
    0,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supplierId) {
      setError("Pilih supplier terlebih dahulu.");
      return;
    }
    if (lines.length === 0) {
      setError("Tambahkan minimal 1 item barang.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "create_purchase_transaction",
        {
          p_supplier_id: supplierId,
          p_purchase_date: purchaseDate,
          p_notes: notes.trim() || null,
          p_update_purchase_price: updatePurchasePrice,
          p_items: lines.map((line) => ({
            product_id: line.product_id,
            quantity: line.quantity,
            unit_cost: line.unit_cost,
          })),
        },
      );

      if (rpcError || !data?.id) {
        setError(rpcError?.message || "Gagal memproses pembelian barang.");
        setSaving(false);
        return;
      }

      router.push(`/purchases/${data.id}`);
      router.refresh();
    } catch {
      setError("Terjadi gangguan koneksi ke server Supabase.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Catat Stok Masuk (Purchase Order)
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Stok gudang akan bertambah secara atomik saat PO disimpan.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || suppliers.length === 0 || products.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Simpan Pembelian &amp; Tambah Stok
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Supplier / Distributor
            </label>
            <select
              required
              value={supplierId}
              onChange={(e) => setSupplierId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {suppliers.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Tanggal Faktur Masuk
            </label>
            <input
              type="date"
              required
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Catatan PO (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="No. surat jalan / keterangan pengiriman"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={updatePurchasePrice}
            onChange={(e) => setUpdatePurchasePrice(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Perbarui harga modal (purchase_price) di master produk sesuai harga
          beli terbaru pada PO ini
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Daftar Item Barang Masuk
          </h2>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Baris Produk
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800">
                <th className="pb-2.5 pr-3">Produk Hardware</th>
                <th className="w-28 pb-2.5 pr-3">Qty</th>
                <th className="w-48 pb-2.5 pr-3">Harga Beli Satuan (Rp)</th>
                <th className="w-44 pb-2.5 pr-3 text-right">Subtotal</th>
                <th className="w-14 pb-2.5 text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {lines.map((line) => {
                const selected = productMap.get(line.product_id);
                const subtotal = line.quantity * line.unit_cost;

                return (
                  <tr key={line.key}>
                    <td className="py-3 pr-3">
                      <select
                        value={line.product_id}
                        onChange={(e) =>
                          handleProductChange(line.key, Number(e.target.value))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.sku}] {p.name} (Stok: {p.stock})
                          </option>
                        ))}
                      </select>
                      {selected && (
                        <p className="mt-1 text-[11px] text-slate-400">
                          Stok saat ini: {selected.stock} unit → setelah PO:{" "}
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {selected.stock + line.quantity} unit
                          </span>
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-3 align-top">
                      <input
                        type="number"
                        min={1}
                        required
                        value={line.quantity}
                        onChange={(e) =>
                          handleQtyChange(line.key, e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </td>
                    <td className="py-3 pr-3 align-top">
                      <input
                        type="number"
                        min={0}
                        required
                        value={line.unit_cost}
                        onChange={(e) =>
                          handleCostChange(line.key, e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </td>
                    <td className="py-3 pr-3 text-right align-top font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      <div className="py-2">{formatRupiah(subtotal)}</div>
                    </td>
                    <td className="py-3 text-right align-top">
                      <button
                        type="button"
                        disabled={lines.length <= 1}
                        onClick={() => removeLine(line.key)}
                        className="mt-1 inline-flex rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30 dark:hover:bg-red-950/40"
                        title="Hapus baris"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-col items-end border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Pembelian (Grand Total)
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
            {formatRupiah(grandTotal)}
          </p>
        </div>
      </div>
    </form>
  );
}
