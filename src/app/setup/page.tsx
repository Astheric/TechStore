import Link from "next/link";
import { Database, CheckCircle2, Terminal, KeyRound, Cpu } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = {
  title: "Setup Supabase",
};

export const dynamic = "force-dynamic";

export default function SetupPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                TechStore POS — Konfigurasi Supabase
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hubungkan aplikasi Next.js Anda ke proyek Supabase
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          {configured ? (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="text-sm">
                <p className="font-semibold">
                  Environment Variable Supabase Terdeteksi
                </p>
                <p className="mt-0.5 text-xs opacity-90">
                  Variabel <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> sudah terisi.
                  Pastikan skema SQL sudah dijalankan sebelum masuk ke aplikasi.
                </p>
                <Link
                  href="/login"
                  className="mt-3 inline-flex items-center rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Lanjut ke Halaman Login
                </Link>
              </div>
            </div>
          ) : (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="text-sm">
                <p className="font-semibold">
                  Kredensial Supabase Belum Dikonfigurasi
                </p>
                <p className="mt-0.5 text-xs opacity-90">
                  Aplikasi belum menemukan <code>NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                  dan <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> yang valid di{" "}
                  <code>.env.local</code>.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-6 text-sm text-slate-700 dark:text-slate-300">
            <section className="space-y-2">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  1
                </span>
                Salin File Environment
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Salin <code>.env.local.example</code> menjadi{" "}
                <code>.env.local</code> lalu isi Project URL, Anon Key, dan
                Service Role Key dari Supabase Dashboard (Project Settings →
                API).
              </p>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3.5 font-mono text-xs text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...`}
              </pre>
            </section>

            <section className="space-y-2">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  2
                </span>
                Jalankan Skema & Fungsi RPC di SQL Editor
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Buka <strong>SQL Editor</strong> di Supabase Dashboard, salin
                seluruh isi file <code>supabase/schema.sql</code>, lalu klik{" "}
                <strong>Run</strong> untuk membuat 8 tabel relasional, kebijakan
                RLS, fungsi transaksi atomik POS & Pembelian, serta bucket Storage{" "}
                <code>product-images</code>.
              </p>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="font-mono">supabase/schema.sql</span>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  3
                </span>
                Jalankan Seeder Awal & Restart Server
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Isi akun pengguna (Admin, Kasir, Gudang), kategori, supplier, 18
                produk hardware beserta gambar lokalnya, serta contoh riwayat
                pembelian & penjualan:
              </p>
              <pre className="flex items-center gap-2 overflow-x-auto rounded-xl bg-slate-900 p-3.5 font-mono text-xs text-emerald-300">
                <Terminal className="h-4 w-4 shrink-0 text-slate-400" />
                <span>npm run seed</span>
              </pre>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Setelah mengubah <code>.env.local</code>, restart{" "}
                <code>npm run dev</code> lalu akses <code>/login</code>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
