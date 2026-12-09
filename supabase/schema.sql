-- =============================================================================
-- TechStore POS — Sistem Informasi Toko Komputer
-- Skema Database PostgreSQL (8 Tabel Relasional + RLS + RPC Atomik + Storage)
-- Jalankan file ini di Supabase Dashboard > SQL Editor
-- =============================================================================

-- 1. Helper Trigger Function untuk kolom updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- =============================================================================
-- 8 TABEL RELASIONAL SESUAI PRD
-- =============================================================================

-- A. Tabel users (Profil Pegawai & Hak Akses RBAC terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name varchar(100) NOT NULL,
    email varchar(100) NOT NULL UNIQUE,
    role varchar(20) NOT NULL DEFAULT 'kasir' CHECK (role IN ('admin', 'kasir', 'gudang')),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- B. Tabel categories (Kategori Perangkat)
CREATE TABLE IF NOT EXISTS public.categories (
    id bigserial PRIMARY KEY,
    name varchar(100) NOT NULL UNIQUE,
    slug varchar(120) NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
    BEFORE UPDATE ON public.categories
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- C. Tabel suppliers (Pemasok Barang)
CREATE TABLE IF NOT EXISTS public.suppliers (
    id bigserial PRIMARY KEY,
    name varchar(150) NOT NULL,
    phone varchar(20) NOT NULL,
    address text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
    BEFORE UPDATE ON public.suppliers
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- D. Tabel products (Master Produk Komputer)
CREATE TABLE IF NOT EXISTS public.products (
    id bigserial PRIMARY KEY,
    category_id bigint NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
    sku varchar(50) NOT NULL UNIQUE,
    name varchar(150) NOT NULL,
    brand varchar(80) NOT NULL,
    specifications text,
    purchase_price numeric(12, 2) NOT NULL CHECK (purchase_price >= 0),
    selling_price numeric(12, 2) NOT NULL CHECK (selling_price >= 0),
    stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
    warranty_months integer NOT NULL DEFAULT 12 CHECK (warranty_months >= 0),
    image varchar(255),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_name ON public.products (name);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products (category_id);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- E. Tabel purchases (Header Pembelian / Stok Masuk)
CREATE TABLE IF NOT EXISTS public.purchases (
    id bigserial PRIMARY KEY,
    invoice_number varchar(50) NOT NULL UNIQUE,
    supplier_id bigint NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    purchase_date date NOT NULL,
    total_amount numeric(15, 2) NOT NULL CHECK (total_amount >= 0),
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_purchases_date ON public.purchases (purchase_date);
CREATE INDEX IF NOT EXISTS idx_purchases_supplier_id ON public.purchases (supplier_id);

DROP TRIGGER IF EXISTS trg_purchases_updated_at ON public.purchases;
CREATE TRIGGER trg_purchases_updated_at
    BEFORE UPDATE ON public.purchases
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- F. Tabel purchase_details (Detail Barang Masuk)
CREATE TABLE IF NOT EXISTS public.purchase_details (
    id bigserial PRIMARY KEY,
    purchase_id bigint NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
    product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_cost numeric(12, 2) NOT NULL CHECK (unit_cost >= 0),
    subtotal numeric(15, 2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS idx_purchase_details_purchase_id ON public.purchase_details (purchase_id);
CREATE INDEX IF NOT EXISTS idx_purchase_details_product_id ON public.purchase_details (product_id);

-- G. Tabel sales (Header Penjualan / Transaksi Kasir)
CREATE TABLE IF NOT EXISTS public.sales (
    id bigserial PRIMARY KEY,
    invoice_code varchar(50) NOT NULL UNIQUE,
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    customer_name varchar(100) NOT NULL DEFAULT 'Pelanggan Umum',
    total_price numeric(15, 2) NOT NULL CHECK (total_price >= 0),
    paid_amount numeric(15, 2) NOT NULL CHECK (paid_amount >= 0),
    change_amount numeric(15, 2) NOT NULL CHECK (change_amount >= 0),
    payment_method varchar(20) NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'transfer', 'qris')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sales_user_id ON public.sales (user_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales (created_at);

DROP TRIGGER IF EXISTS trg_sales_updated_at ON public.sales;
CREATE TRIGGER trg_sales_updated_at
    BEFORE UPDATE ON public.sales
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- H. Tabel sale_details (Detail Item Penjualan)
CREATE TABLE IF NOT EXISTS public.sale_details (
    id bigserial PRIMARY KEY,
    sale_id bigint NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
    product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
    unit_cost numeric(12, 2),
    subtotal numeric(15, 2) NOT NULL CHECK (subtotal >= 0),
    serial_number varchar(100)
);

CREATE INDEX IF NOT EXISTS idx_sale_details_sale_id ON public.sale_details (sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_details_product_id ON public.sale_details (product_id);

-- =============================================================================
-- HELPER RBAC & ROW LEVEL SECURITY (RLS)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.users WHERE id = auth.uid() AND is_active = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users WHERE id = auth.uid() AND is_active = true
    );
$$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_details ENABLE ROW LEVEL SECURITY;

-- Policies: users
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin" ON public.users
    FOR SELECT USING (
        id = auth.uid() OR public.get_my_role() = 'admin'
    );

DROP POLICY IF EXISTS "users_admin_manage" ON public.users;
CREATE POLICY "users_admin_manage" ON public.users
    FOR ALL USING (public.get_my_role() = 'admin')
    WITH CHECK (public.get_my_role() = 'admin');

-- Policies: categories (Semua staff aktif lihat; Admin & Gudang CRUD)
DROP POLICY IF EXISTS "categories_select_staff" ON public.categories;
CREATE POLICY "categories_select_staff" ON public.categories
    FOR SELECT USING (public.is_active_staff());

DROP POLICY IF EXISTS "categories_write_admin_gudang" ON public.categories;
CREATE POLICY "categories_write_admin_gudang" ON public.categories
    FOR ALL USING (public.get_my_role() IN ('admin', 'gudang'))
    WITH CHECK (public.get_my_role() IN ('admin', 'gudang'));

-- Policies: suppliers (Admin & Gudang)
DROP POLICY IF EXISTS "suppliers_admin_gudang" ON public.suppliers;
CREATE POLICY "suppliers_admin_gudang" ON public.suppliers
    FOR ALL USING (public.get_my_role() IN ('admin', 'gudang'))
    WITH CHECK (public.get_my_role() IN ('admin', 'gudang'));

-- Policies: products (Semua staff aktif lihat; Admin & Gudang CRUD)
DROP POLICY IF EXISTS "products_select_staff" ON public.products;
CREATE POLICY "products_select_staff" ON public.products
    FOR SELECT USING (public.is_active_staff());

DROP POLICY IF EXISTS "products_write_admin_gudang" ON public.products;
CREATE POLICY "products_write_admin_gudang" ON public.products
    FOR ALL USING (public.get_my_role() IN ('admin', 'gudang'))
    WITH CHECK (public.get_my_role() IN ('admin', 'gudang'));

-- Policies: purchases & purchase_details (Admin & Gudang)
DROP POLICY IF EXISTS "purchases_admin_gudang" ON public.purchases;
CREATE POLICY "purchases_admin_gudang" ON public.purchases
    FOR ALL USING (public.get_my_role() IN ('admin', 'gudang'))
    WITH CHECK (public.get_my_role() IN ('admin', 'gudang'));

DROP POLICY IF EXISTS "purchase_details_admin_gudang" ON public.purchase_details;
CREATE POLICY "purchase_details_admin_gudang" ON public.purchase_details
    FOR ALL USING (public.get_my_role() IN ('admin', 'gudang'))
    WITH CHECK (public.get_my_role() IN ('admin', 'gudang'));

-- Policies: sales & sale_details (Admin semua; Kasir hanya milik sendiri)
DROP POLICY IF EXISTS "sales_select_admin_or_own_kasir" ON public.sales;
CREATE POLICY "sales_select_admin_or_own_kasir" ON public.sales
    FOR SELECT USING (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'kasir' AND user_id = auth.uid())
    );

DROP POLICY IF EXISTS "sales_insert_admin_kasir" ON public.sales;
CREATE POLICY "sales_insert_admin_kasir" ON public.sales
    FOR INSERT WITH CHECK (
        public.get_my_role() IN ('admin', 'kasir') AND user_id = auth.uid()
    );

DROP POLICY IF EXISTS "sale_details_select_admin_or_own_kasir" ON public.sale_details;
CREATE POLICY "sale_details_select_admin_or_own_kasir" ON public.sale_details
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.sales s
            WHERE s.id = sale_details.sale_id
              AND (public.get_my_role() = 'admin' OR (public.get_my_role() = 'kasir' AND s.user_id = auth.uid()))
        )
    );

DROP POLICY IF EXISTS "sale_details_insert_admin_kasir" ON public.sale_details;
CREATE POLICY "sale_details_insert_admin_kasir" ON public.sale_details
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.sales s
            WHERE s.id = sale_details.sale_id
              AND public.get_my_role() IN ('admin', 'kasir')
              AND s.user_id = auth.uid()
        )
    );

-- =============================================================================
-- ATOMIC RPC FUNCTIONS (TRANSAKSI STOK MASUK & POS KASIR)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.create_purchase_transaction(
    p_supplier_id bigint,
    p_purchase_date date,
    p_notes text,
    p_update_purchase_price boolean,
    p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_role text;
    v_prefix text;
    v_max_suffix integer;
    v_invoice_number text;
    v_total_amount numeric(15, 2) := 0;
    v_purchase_id bigint;
    v_item jsonb;
    v_product record;
    v_qty integer;
    v_unit_cost numeric(12, 2);
    v_subtotal numeric(15, 2);
    v_product_ids bigint[];
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    SELECT role INTO v_role FROM public.users WHERE id = v_user_id AND is_active = true;
    IF v_role IS NULL OR v_role NOT IN ('admin', 'gudang') THEN
        RAISE EXCEPTION 'Akses ditolak: hanya Admin atau Staf Gudang yang dapat mencatat faktur pembelian.';
    END IF;

    IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Minimal harus ada satu item produk pada faktur pembelian.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.suppliers WHERE id = p_supplier_id) THEN
        RAISE EXCEPTION 'Supplier tidak ditemukan.';
    END IF;

    -- Lock semua produk yang terlibat dalam urutan id menaik untuk cegah deadlock
    SELECT array_agg(DISTINCT (elem->>'product_id')::bigint ORDER BY (elem->>'product_id')::bigint)
    INTO v_product_ids
    FROM jsonb_array_elements(p_items) elem;

    PERFORM 1 FROM public.products WHERE id = ANY(v_product_ids) ORDER BY id FOR UPDATE;

    -- Hitung total nominal
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := (v_item->>'quantity')::integer;
        v_unit_cost := ROUND((v_item->>'unit_cost')::numeric, 2);

        IF v_qty < 1 THEN
            RAISE EXCEPTION 'Jumlah barang masuk minimal 1 unit.';
        END IF;
        IF v_unit_cost < 0 THEN
            RAISE EXCEPTION 'Harga beli satuan tidak boleh negatif.';
        END IF;

        SELECT id INTO v_product FROM public.products WHERE id = (v_item->>'product_id')::bigint;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Salah satu produk yang dipilih tidak ditemukan.';
        END IF;

        v_subtotal := ROUND(v_qty * v_unit_cost, 2);
        v_total_amount := v_total_amount + v_subtotal;
    END LOOP;

    -- Generate PO-YYYYMMDD-XXX
    v_prefix := 'PO-' || to_char(p_purchase_date, 'YYYYMMDD') || '-';
    SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM LENGTH(v_prefix) + 1) AS integer)), 0)
    INTO v_max_suffix
    FROM public.purchases
    WHERE invoice_number LIKE v_prefix || '%';

    v_invoice_number := v_prefix || LPAD((v_max_suffix + 1)::text, 3, '0');

    INSERT INTO public.purchases (invoice_number, supplier_id, user_id, purchase_date, total_amount, notes)
    VALUES (
        v_invoice_number,
        p_supplier_id,
        v_user_id,
        p_purchase_date,
        ROUND(v_total_amount, 2),
        NULLIF(BTRIM(COALESCE(p_notes, '')), '')
    )
    RETURNING id INTO v_purchase_id;

    -- Insert details dan tambah stok produk
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := (v_item->>'quantity')::integer;
        v_unit_cost := ROUND((v_item->>'unit_cost')::numeric, 2);
        v_subtotal := ROUND(v_qty * v_unit_cost, 2);

        INSERT INTO public.purchase_details (purchase_id, product_id, quantity, unit_cost, subtotal)
        VALUES (v_purchase_id, (v_item->>'product_id')::bigint, v_qty, v_unit_cost, v_subtotal);

        UPDATE public.products
        SET stock = stock + v_qty,
            purchase_price = CASE WHEN COALESCE(p_update_purchase_price, true) THEN v_unit_cost ELSE purchase_price END
        WHERE id = (v_item->>'product_id')::bigint;
    END LOOP;

    RETURN jsonb_build_object(
        'id', v_purchase_id,
        'invoice_number', v_invoice_number,
        'total_amount', ROUND(v_total_amount, 2)
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.create_sale_transaction(
    p_customer_name text,
    p_payment_method text,
    p_paid_amount numeric,
    p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_role text;
    v_cashier_name text;
    v_customer text;
    v_method text;
    v_prefix text;
    v_max_suffix integer;
    v_invoice_code text;
    v_total_price numeric(15, 2) := 0;
    v_paid numeric(15, 2);
    v_change numeric(15, 2);
    v_sale_id bigint;
    v_item jsonb;
    v_req record;
    v_product record;
    v_qty integer;
    v_subtotal numeric(15, 2);
    v_product_ids bigint[];
    v_updated_stocks jsonb := '{}'::jsonb;
    v_created_at timestamptz;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    SELECT role, name INTO v_role, v_cashier_name
    FROM public.users
    WHERE id = v_user_id AND is_active = true;

    IF v_role IS NULL OR v_role NOT IN ('admin', 'kasir') THEN
        RAISE EXCEPTION 'Akses ditolak: hanya Admin atau Kasir yang dapat memproses transaksi penjualan.';
    END IF;

    IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Keranjang belanja masih kosong. Pilih minimal satu produk.';
    END IF;

    v_method := COALESCE(p_payment_method, 'cash');
    IF v_method NOT IN ('cash', 'transfer', 'qris') THEN
        RAISE EXCEPTION 'Metode pembayaran tidak valid.';
    END IF;

    v_customer := COALESCE(NULLIF(BTRIM(COALESCE(p_customer_name, '')), ''), 'Pelanggan Umum');

    SELECT array_agg(DISTINCT (elem->>'product_id')::bigint ORDER BY (elem->>'product_id')::bigint)
    INTO v_product_ids
    FROM jsonb_array_elements(p_items) elem;

    -- Lock produk dalam urutan deterministik
    PERFORM 1 FROM public.products WHERE id = ANY(v_product_ids) ORDER BY id FOR UPDATE;

    -- Agregasi qty per product_id untuk validasi stok total (menangani baris produk ganda dengan SN berbeda)
    FOR v_req IN
        SELECT (elem->>'product_id')::bigint AS product_id,
               SUM((elem->>'quantity')::integer) AS total_qty
        FROM jsonb_array_elements(p_items) elem
        GROUP BY (elem->>'product_id')::bigint
        ORDER BY (elem->>'product_id')::bigint
    LOOP
        IF v_req.total_qty < 1 THEN
            RAISE EXCEPTION 'Jumlah unit minimal 1.';
        END IF;

        SELECT id, name, stock INTO v_product FROM public.products WHERE id = v_req.product_id;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Salah satu produk di keranjang tidak ditemukan di katalog.';
        END IF;

        IF v_product.stock < v_req.total_qty THEN
            RAISE EXCEPTION 'Stok produk "%" tidak mencukupi (tersedia % unit, diminta % unit).',
                v_product.name, v_product.stock, v_req.total_qty;
        END IF;
    END LOOP;

    -- Hitung total belanja berdasarkan harga jual master saat ini
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := (v_item->>'quantity')::integer;
        IF v_qty < 1 THEN
            RAISE EXCEPTION 'Jumlah unit minimal 1.';
        END IF;
        SELECT selling_price INTO v_product FROM public.products WHERE id = (v_item->>'product_id')::bigint;
        v_total_price := v_total_price + ROUND(v_qty * v_product.selling_price, 2);
    END LOOP;

    v_total_price := ROUND(v_total_price, 2);

    IF v_method = 'cash' THEN
        v_paid := ROUND(COALESCE(p_paid_amount, 0), 2);
        IF v_paid < v_total_price THEN
            RAISE EXCEPTION 'Nominal uang bayar tunai kurang dari total belanja.';
        END IF;
        v_change := ROUND(v_paid - v_total_price, 2);
    ELSE
        v_paid := v_total_price;
        v_change := 0;
    END IF;

    -- Generate INV-YYYYMMDD-XXX (zona waktu Asia/Jakarta)
    v_prefix := 'INV-' || to_char(timezone('Asia/Jakarta', now()), 'YYYYMMDD') || '-';
    SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_code FROM LENGTH(v_prefix) + 1) AS integer)), 0)
    INTO v_max_suffix
    FROM public.sales
    WHERE invoice_code LIKE v_prefix || '%';

    v_invoice_code := v_prefix || LPAD((v_max_suffix + 1)::text, 3, '0');

    INSERT INTO public.sales (invoice_code, user_id, customer_name, total_price, paid_amount, change_amount, payment_method)
    VALUES (v_invoice_code, v_user_id, v_customer, v_total_price, v_paid, v_change, v_method)
    RETURNING id, created_at INTO v_sale_id, v_created_at;

    -- Insert sale_details dengan penguncian harga historis (unit_price & unit_cost)
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := (v_item->>'quantity')::integer;
        SELECT id, selling_price, purchase_price INTO v_product
        FROM public.products WHERE id = (v_item->>'product_id')::bigint;

        v_subtotal := ROUND(v_qty * v_product.selling_price, 2);

        INSERT INTO public.sale_details (sale_id, product_id, quantity, unit_price, unit_cost, subtotal, serial_number)
        VALUES (
            v_sale_id,
            v_product.id,
            v_qty,
            v_product.selling_price,
            v_product.purchase_price,
            v_subtotal,
            NULLIF(BTRIM(COALESCE(v_item->>'serial_number', '')), '')
        );
    END LOOP;

    -- Kurangi stok produk dan kumpulkan stok terbaru
    FOR v_req IN
        SELECT (elem->>'product_id')::bigint AS product_id,
               SUM((elem->>'quantity')::integer) AS total_qty
        FROM jsonb_array_elements(p_items) elem
        GROUP BY (elem->>'product_id')::bigint
    LOOP
        UPDATE public.products
        SET stock = stock - v_req.total_qty
        WHERE id = v_req.product_id
        RETURNING stock INTO v_product;

        v_updated_stocks := v_updated_stocks || jsonb_build_object(v_req.product_id::text, v_product.stock);
    END LOOP;

    RETURN jsonb_build_object(
        'id', v_sale_id,
        'invoice_code', v_invoice_code,
        'customer_name', v_customer,
        'cashier_name', v_cashier_name,
        'payment_method', v_method,
        'total_price', v_total_price,
        'paid_amount', v_paid,
        'change_amount', v_change,
        'created_at', v_created_at,
        'updated_stocks', v_updated_stocks
    );
END;
$$;

-- =============================================================================
-- HAK AKSES ROLE POSTGRESQL UNTUK POSTGREST (service_role & authenticated)
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_purchase_transaction(bigint, date, text, boolean, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_sale_transaction(text, text, numeric, jsonb) TO authenticated, service_role;

-- =============================================================================
-- SUPABASE STORAGE BUCKET UNTUK FOTO PRODUK
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'product-images',
    'product-images',
    true,
    2097152, -- 2 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read" ON storage.objects
    FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_admin_gudang_write" ON storage.objects;
CREATE POLICY "product_images_admin_gudang_write" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'product-images' AND public.get_my_role() IN ('admin', 'gudang')
    );

DROP POLICY IF EXISTS "product_images_admin_gudang_delete" ON storage.objects;
CREATE POLICY "product_images_admin_gudang_delete" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'product-images' AND public.get_my_role() IN ('admin', 'gudang')
    );
