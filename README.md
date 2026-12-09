# TechStore POS — Sistem Informasi Toko Komputer

Aplikasi internal manajemen inventaris dan kasir (**Point of Sale**) untuk toko retail komputer, dibangun dengan **Next.js 16 (App Router + TypeScript + Tailwind CSS)** dan **Supabase** (PostgreSQL, Auth, Row Level Security, RPC PL/pgSQL, Storage).

## Fitur Utama

- **Autentikasi & RBAC Ketat (3 Peran)**:
  - **Administrator (`admin`)**: Akses penuh — Dashboard eksekutif, POS, Katalog Produk & Kategori, Supplier, Pembelian (PO), Riwayat Penjualan seluruh kasir, Laporan Penjualan/Pembelian/Inventaris (Print & Ekspor CSV), dan Kelola Pengguna.
  - **Kasir (`kasir`)**: Terminal Kasir Split-Screen (`POS`), Katalog Produk (tanpa informasi harga modal/laba), Kategori (read-only), Riwayat & Cetak Struk transaksi milik kasir sendiri.
  - **Staf Gudang (`gudang`)**: Dashboard Gudang, CRUD Produk & Upload Gambar, CRUD Kategori & Supplier, Transaksi Pembelian/Stok Masuk (PO), Laporan Pembelian & Valuasi Stok.
- **Terminal Kasir Split-Screen (65% / 35%)**:
  - Pencarian cepat & scan barcode SKU (`F2` / `/`, `Enter` untuk SKU persis).
  - Input **Serial Number (S/N)** opsional per item untuk pencatatan klaim garansi hardware.
  - Pembayaran **Tunai** (tombol nominal cepat + hitung kembalian otomatis), **Transfer Bank**, dan **QRIS**.
  - Pengurangan stok & pembuatan nomor invoice dilakukan **secara atomik** di dalam fungsi PostgreSQL `create_sale_transaction` (`FOR UPDATE` row lock) dan mengunci harga jual historis.
- **Cetak Struk Thermal 80mm & Invoice A5**:
  - Tampilan cetak khusus (`@media print`) untuk struk thermal 80mm dan invoice garansi formal A5.
- **Manajemen Pembelian (Purchase Order)**:
  - Pengadaan multi-baris via RPC `create_purchase_transaction` dengan opsi pembaruan otomatis harga modal master produk.
- **Clean Tech-Minimalist UI & Dark Mode**:
  - Tipografi `Inter` + `JetBrains Mono` (`tabular-nums` pada seluruh nominal Rupiah, SKU, dan stok) serta toggle Dark Mode persisten.

---

## Panduan Setup Supabase & Menjalankan Aplikasi

### 1. Buat Proyek Supabase Baru

1. Masuk ke [Supabase Dashboard](https://supabase.com/dashboard) dan buat proyek baru.
2. Catat **Project URL**, **anon public key**, dan **service_role key** dari menu **Project Settings → API**.

### 2. Konfigurasi `.env.local`

Salin `.env.local.example` menjadi `.env.local` di root proyek:

```bash
cp .env.local.example .env.local
```

Isi dengan kredensial Supabase Anda:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> **Catatan**: `SUPABASE_SERVICE_ROLE_KEY` hanya dijalankan di sisi server (Route Handler `/api/users/*`, `/api/upload`, dan skrip `scripts/seed.mjs`) serta tidak pernah dikirim ke browser.

### 3. Jalankan Skema Database (`supabase/schema.sql`)

1. Buka **SQL Editor** di Supabase Dashboard Anda.
2. Buka file `supabase/schema.sql`, salin seluruh isinya, tempel di SQL Editor, lalu klik **Run**.
3. Skrip ini otomatis membuat:
   - 8 tabel relasional (`users`, `categories`, `suppliers`, `products`, `purchases`, `purchase_details`, `sales`, `sale_details`)
   - Index pencarian & constraint `ON DELETE RESTRICT` / `ON DELETE CASCADE`
   - Kebijakan Row Level Security (RLS) sesuai peran `admin`, `kasir`, dan `gudang`
   - Fungsi RPC atomik `create_purchase_transaction` dan `create_sale_transaction`
   - Bucket Storage publik `product-images`

### 4. Jalankan Seeder Data Awal

Pastikan dependensi sudah terpasang (`npm install`), lalu jalankan:

```bash
npm run seed
```

Skrip `scripts/seed.mjs` akan mengisi:
- 4 akun staf di Supabase Auth + tabel `users` (Admin, 2 Kasir, Staf Gudang)
- 8 kategori komponen hardware
- 4 distributor/supplier resmi
- 18 produk komputer lengkap beserta gambar lokal pada `public/images/products/`
- Contoh transaksi pembelian (PO) dan penjualan awal

*(Catatan: Kredensial default seeder dapat dilihat di `scripts/seed.mjs`.)*

### 5. Jalankan Server Pengembangan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) dan login menggunakan akun staf yang terdaftar.
