"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Upload,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/format";
import { ProductThumbnail } from "@/components/ProductThumbnail";
import type { Category, Product } from "@/types/database";

interface ProductFormProps {
  categories: Category[];
  product?: Product;
}

export function ProductForm({ categories, product }: ProductFormProps) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [sku, setSku] = useState(product?.sku ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState<number>(
    product?.category_id ?? categories[0]?.id ?? 0,
  );
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [purchasePrice, setPurchasePrice] = useState(
    String(product?.purchase_price ?? 0),
  );
  const [sellingPrice, setSellingPrice] = useState(
    String(product?.selling_price ?? 0),
  );
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [warrantyMonths, setWarrantyMonths] = useState(
    String(product?.warranty_months ?? 12),
  );
  const [specifications, setSpecifications] = useState(
    product?.specifications ?? "",
  );
  const [image, setImage] = useState<string | null>(product?.image ?? null);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numPurchase = Math.max(0, Number(purchasePrice) || 0);
  const numSelling = Math.max(0, Number(sellingPrice) || 0);
  const marginNominal = numSelling - numPurchase;
  const marginPct =
    numPurchase > 0 ? ((marginNominal / numPurchase) * 100).toFixed(1) : "0.0";

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    if (
      !["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(
        file.type,
      )
    ) {
      setError("Format gambar harus JPG, JPEG, PNG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 2 MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Gagal mengunggah gambar produk.");
        return;
      }

      setImage(payload.url);
    } catch {
      setError("Terjadi gangguan koneksi saat mengunggah gambar.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanBrand = brand.trim();
    const numStock = Math.max(0, Math.floor(Number(stock) || 0));
    const numWarranty = Math.max(0, Math.floor(Number(warrantyMonths) || 0));

    if (!cleanSku || !cleanName || !cleanBrand || !categoryId) {
      setError("SKU, Nama Produk, Merek, dan Kategori wajib diisi.");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const record = {
      sku: cleanSku,
      name: cleanName,
      category_id: categoryId,
      brand: cleanBrand,
      purchase_price: numPurchase,
      selling_price: numSelling,
      stock: numStock,
      warranty_months: numWarranty,
      specifications: specifications.trim() || null,
      image,
    };

    if (isEdit && product) {
      const { error: updateErr } = await supabase
        .from("products")
        .update(record)
        .eq("id", product.id);

      if (updateErr) {
        setError(
          updateErr.code === "23505"
            ? `SKU "${cleanSku}" sudah digunakan produk lain.`
            : updateErr.message,
        );
        setSaving(false);
        return;
      }

      router.push(`/products/${product.id}`);
      router.refresh();
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from("products")
        .insert(record)
        .select("id")
        .single();

      if (insertErr || !inserted) {
        setError(
          insertErr?.code === "23505"
            ? `SKU "${cleanSku}" sudah terdaftar.`
            : insertErr?.message || "Gagal menyimpan produk baru.",
        );
        setSaving(false);
        return;
      }

      router.push(`/products/${inserted.id}`);
      router.refresh();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={product ? `/products/${product.id}` : "/products"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isEdit ? `Edit Produk: ${product?.name}` : "Tambah Produk Baru"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Lengkapi informasi SKU, kategori, harga modal/jual, garansi, dan
              foto produk.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {isEdit ? "Simpan Perubahan" : "Simpan Produk"}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Kode SKU / Barcode
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="CPU-AMD-7800X3D"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Kategori Hardware
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Nama Produk
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="AMD Ryzen 7 7800X3D 8-Core AM5"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Merek (Brand)
              </label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="AMD / ASUS / Corsair"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Harga Modal / Beli (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Harga Jual Retail (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Estimasi Margin Per Unit
            </span>
            <span
              className={`font-mono font-bold tabular-nums ${
                marginNominal >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {formatRupiah(marginNominal)} ({marginPct}%)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Stok Fisik Saat Ini
              </label>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Masa Garansi (Bulan)
              </label>
              <input
                type="number"
                min={0}
                required
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Spesifikasi Teknis
            </label>
            <textarea
              rows={4}
              value={specifications}
              onChange={(e) => setSpecifications(e.target.value)}
              placeholder="Ringkasan spesifikasi hardware, socket, clock speed, kapasitas, dll."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Gambar Produk
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Format JPG, PNG, atau WEBP (maksimal 2 MB).
            </p>
          </div>

          <ProductThumbnail src={image} alt={name || "Preview"} size="lg" />

          <div className="flex flex-col gap-2">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? "Mengunggah..." : "Unggah Gambar ke Supabase"}
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={handleImageUpload}
              />
            </label>

            {image && (
              <button
                type="button"
                onClick={() => setImage(null)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Gambar
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Path / URL Gambar Aktif
            </label>
            <input
              type="text"
              value={image ?? ""}
              onChange={(e) => setImage(e.target.value || null)}
              placeholder="/images/products/SKU.webp atau https://..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
