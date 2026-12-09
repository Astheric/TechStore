"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Tags,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";

export interface CategoryWithCount {
  id: number;
  name: string;
  slug: string;
  productCount: number;
}

interface CategoriesManagerProps {
  initialCategories: CategoryWithCount[];
  canManage: boolean;
}

export function CategoriesManager({
  initialCategories,
  canManage,
}: CategoriesManagerProps) {
  const router = useRouter();
  const [categories, setCategories] =
    useState<CategoryWithCount[]>(initialCategories);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryWithCount | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setModalError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryWithCount) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setModalError(null);
    setModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editing) {
      setSlug(slugify(val));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSaving(true);

    const cleanName = name.trim();
    const cleanSlug = slugify(slug || cleanName);

    if (!cleanName || !cleanSlug) {
      setModalError("Nama dan slug kategori wajib diisi.");
      setSaving(false);
      return;
    }

    const supabase = createClient();

    if (editing) {
      const { data, error } = await supabase
        .from("categories")
        .update({
          name: cleanName,
          slug: cleanSlug,
        })
        .eq("id", editing.id)
        .select("id, name, slug")
        .single();

      if (error || !data) {
        setModalError(
          error?.code === "23505"
            ? "Nama atau slug kategori sudah digunakan."
            : error?.message || "Gagal memperbarui kategori.",
        );
        setSaving(false);
        return;
      }

      setCategories((prev) =>
        prev.map((c) =>
          c.id === editing.id
            ? { ...data, productCount: editing.productCount }
            : c,
        ),
      );
      setFeedback({
        type: "success",
        text: `Kategori "${data.name}" berhasil diperbarui.`,
      });
    } else {
      const { data, error } = await supabase
        .from("categories")
        .insert({
          name: cleanName,
          slug: cleanSlug,
        })
        .select("id, name, slug")
        .single();

      if (error || !data) {
        setModalError(
          error?.code === "23505"
            ? "Nama atau slug kategori sudah ada."
            : error?.message || "Gagal menambahkan kategori.",
        );
        setSaving(false);
        return;
      }

      setCategories((prev) => [...prev, { ...data, productCount: 0 }]);
      setFeedback({
        type: "success",
        text: `Kategori "${data.name}" berhasil ditambahkan.`,
      });
    }

    setSaving(false);
    setModalOpen(false);
    router.refresh();
  };

  const handleDelete = async (cat: CategoryWithCount) => {
    if (!confirm(`Hapus kategori "${cat.name}"?`)) return;
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", cat.id);

    if (error) {
      const isFk =
        error.code === "23503" ||
        error.message.toLowerCase().includes("foreign key");
      setFeedback({
        type: "error",
        text: isFk
          ? `Kategori "${cat.name}" tidak dapat dihapus karena masih digunakan oleh ${cat.productCount} produk.`
          : error.message,
      });
      return;
    }

    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    setFeedback({
      type: "success",
      text: `Kategori "${cat.name}" berhasil dihapus.`,
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kategori Hardware &amp; Produk
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Klasifikasi komponen PC, laptop, monitor, dan aksesoris toko.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                  <Tags className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    {cat.name}
                  </h2>
                  <p className="font-mono text-xs text-slate-400">
                    /{cat.slug}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                {cat.productCount} SKU
              </span>
            </div>

            {canManage && (
              <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {modalOpen && canManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? "Edit Kategori" : "Tambah Kategori Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Contoh: Processor"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Slug URL
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  placeholder="processor"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Simpan" : "Tambah Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
