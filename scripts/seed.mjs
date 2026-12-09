import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Error: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env.local",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const SEED_USERS = [
  {
    name: "Maulana Aulia Rahman (Admin)",
    email: "admin@tokokomputer.test",
    role: "admin",
  },
  {
    name: "Maulana Aulia Rahman (Kasir)",
    email: "kasir@tokokomputer.test",
    role: "kasir",
  },
  {
    name: "Maulana Aulia Rahman (Kasir 2)",
    email: "kasir2@tokokomputer.test",
    role: "kasir",
  },
  {
    name: "Maulana Aulia Rahman (Gudang)",
    email: "gudang@tokokomputer.test",
    role: "gudang",
  },
];

const CATEGORIES = [
  { name: "Processor", slug: "processor" },
  { name: "GPU / VGA", slug: "gpu-vga" },
  { name: "RAM", slug: "ram" },
  { name: "SSD & Storage", slug: "ssd-storage" },
  { name: "Motherboard", slug: "motherboard" },
  { name: "Power Supply", slug: "power-supply" },
  { name: "Monitor", slug: "monitor" },
  { name: "Laptop", slug: "laptop" },
  { name: "Periferal & Aksesoris", slug: "periferal-aksesoris" },
];

const SUPPLIERS = [
  {
    name: "PT Megacom Distribusi Nusantara",
    phone: "0812-8890-1122",
    address: "Mangga Dua Mall Lt. 4 Blok A No. 18, Jakarta Pusat",
  },
  {
    name: "CV Surya Tech Jaya",
    phone: "0813-9901-4455",
    address: "Harco Mangga Dua Plaza Blok B2 No. 7, Jakarta",
  },
  {
    name: "PT Nusantara Komputindo Abadi",
    phone: "0821-7765-3300",
    address: "Ruko Orion Dusit Blok C No. 12, Jakarta Barat",
  },
  {
    name: "IndoGaming Peripheral Supply",
    phone: "0856-4432-9910",
    address: "Jl. Jend. Sudirman Kav. 45, Tangerang Selatan",
  },
];

const PRODUCTS = [
  {
    category: "Processor",
    sku: "CPU-AMD-7800X3D",
    name: "AMD Ryzen 7 7800X3D 8-Core 16-Thread AM5",
    brand: "AMD",
    specifications:
      "Socket AM5 | 8 Cores / 16 Threads | Base 4.2GHz / Boost 5.0GHz | 96MB L3 3D V-Cache",
    purchase_price: 5850000,
    selling_price: 6450000,
    stock: 9,
    warranty_months: 36,
    image: "/images/products/CPU-AMD-7800X3D.webp",
  },
  {
    category: "Processor",
    sku: "CPU-INT-14600K",
    name: "Intel Core i5-14600K LGA1700 Box",
    brand: "Intel",
    specifications:
      "Socket LGA1700 | 14 Cores (6P+8E) / 20 Threads | Boost up to 5.3GHz | DDR4/DDR5",
    purchase_price: 4550000,
    selling_price: 5090000,
    stock: 4,
    warranty_months: 36,
    image: "/images/products/CPU-INT-14600K.jpg",
  },
  {
    category: "GPU / VGA",
    sku: "GPU-ASUS-4070S",
    name: "ASUS Dual GeForce RTX 4070 Super OC 12GB GDDR6X",
    brand: "ASUS",
    specifications:
      "12GB GDDR6X | 192-bit | Boost 2550MHz | Dual Axial-Tech Fan | PCIe 4.0",
    purchase_price: 9800000,
    selling_price: 10850000,
    stock: 3,
    warranty_months: 36,
    image: "/images/products/GPU-ASUS-4070S.png",
  },
  {
    category: "GPU / VGA",
    sku: "GPU-MSI-4060V2X",
    name: "MSI GeForce RTX 4060 Ventus 2X Black OC 8GB",
    brand: "MSI",
    specifications:
      "8GB GDDR6 | 128-bit | DLSS 3 | 1x HDMI 2.1a, 3x DisplayPort 1.4a",
    purchase_price: 4650000,
    selling_price: 5190000,
    stock: 11,
    warranty_months: 36,
    image: "/images/products/GPU-MSI-4060V2X.jpg",
  },
  {
    category: "GPU / VGA",
    sku: "GPU-SAP-7800XT",
    name: "Sapphire Pulse Radeon RX 7800 XT 16GB GDDR6",
    brand: "Sapphire",
    specifications:
      "16GB GDDR6 | 256-bit | RDNA 3 | Dual-X Cooling | 2x HDMI, 2x DP",
    purchase_price: 8100000,
    selling_price: 8950000,
    stock: 0,
    warranty_months: 24,
    image: "/images/products/GPU-SAP-7800XT.jpg",
  },
  {
    category: "RAM",
    sku: "RAM-COR-32D560",
    name: "Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz",
    brand: "Corsair",
    specifications:
      "DDR5 6000MT/s | CL36 | Intel XMP 3.0 & AMD EXPO | 10-Zone Dynamic RGB",
    purchase_price: 1780000,
    selling_price: 2050000,
    stock: 14,
    warranty_months: 60,
    image: "/images/products/RAM-COR-32D560.webp",
  },
  {
    category: "RAM",
    sku: "RAM-KNG-16D432",
    name: "Kingston Fury Beast 16GB (2x8GB) DDR4 3200MHz",
    brand: "Kingston",
    specifications:
      "DDR4 3200MT/s | CL16 | Low-Profile Heat Spreader | Intel XMP Ready",
    purchase_price: 620000,
    selling_price: 750000,
    stock: 24,
    warranty_months: 60,
    image: "/images/products/RAM-KNG-16D432.jpg",
  },
  {
    category: "SSD & Storage",
    sku: "SSD-SAM-990P1T",
    name: "Samsung 990 PRO NVMe M.2 SSD 1TB PCIe 4.0",
    brand: "Samsung",
    specifications:
      "M.2 2280 | PCIe 4.0 x4 NVMe 2.0 | Read 7450 MB/s | Write 6900 MB/s",
    purchase_price: 1520000,
    selling_price: 1790000,
    stock: 16,
    warranty_months: 60,
    image: "/images/products/SSD-SAM-990P1T.jpg",
  },
  {
    category: "SSD & Storage",
    sku: "SSD-WD-SN770-1T",
    name: "WD Black SN770 1TB NVMe Gen4 SSD",
    brand: "Western Digital",
    specifications: "M.2 2280 | PCIe Gen4 | Read 5150 MB/s | Write 4900 MB/s",
    purchase_price: 1120000,
    selling_price: 1325000,
    stock: 5,
    warranty_months: 60,
    image: "/images/products/SSD-WD-SN770-1T.jpg",
  },
  {
    category: "Motherboard",
    sku: "MOB-MSI-B650M",
    name: "MSI MAG B650M Mortar WiFi AM5 Micro-ATX",
    brand: "MSI",
    specifications:
      "Socket AM5 | DDR5 up to 7600MHz | 2x M.2 Gen4 | Wi-Fi 6E & 2.5G LAN",
    purchase_price: 3150000,
    selling_price: 3590000,
    stock: 8,
    warranty_months: 36,
    image: "/images/products/MOB-MSI-B650M.png",
  },
  {
    category: "Motherboard",
    sku: "MOB-GB-B760M",
    name: "Gigabyte B760M AORUS Elite AX DDR5 LGA1700",
    brand: "Gigabyte",
    specifications:
      "LGA1700 | 12+1+1 Twin Hybrid VRM | Wi-Fi 6E | USB-C 20Gbps",
    purchase_price: 2750000,
    selling_price: 3150000,
    stock: 6,
    warranty_months: 36,
    image: "/images/products/MOB-GB-B760M.png",
  },
  {
    category: "Power Supply",
    sku: "PSU-COR-RM750E",
    name: "Corsair RM750e 750W 80+ Gold Full Modular ATX 3.0",
    brand: "Corsair",
    specifications:
      "750W | 80+ Gold | ATX 3.0 & PCIe 5.0 12VHPWR | Zero RPM Fan Mode",
    purchase_price: 1580000,
    selling_price: 1850000,
    stock: 10,
    warranty_months: 84,
    image: "/images/products/PSU-COR-RM750E.png",
  },
  {
    category: "Power Supply",
    sku: "PSU-FSP-HV650",
    name: "FSP HV PRO 650W 80+ Bronze Non-Modular",
    brand: "FSP",
    specifications:
      "650W | 80+ Bronze | DC-to-DC Circuit Design | 120mm Quiet Fan",
    purchase_price: 760000,
    selling_price: 890000,
    stock: 15,
    warranty_months: 36,
    image: "/images/products/PSU-FSP-HV650.jpg",
  },
  {
    category: "Monitor",
    sku: "MON-LG-27GP850",
    name: 'LG UltraGear 27GP850-B 27" QHD Nano IPS 165Hz',
    brand: "LG",
    specifications:
      '27" 2560x1440 QHD | Nano IPS 1ms GtG | 165Hz (OC 180Hz) | G-Sync Compatible',
    purchase_price: 4650000,
    selling_price: 5250000,
    stock: 4,
    warranty_months: 36,
    image: "/images/products/MON-LG-27GP850.jpg",
  },
  {
    category: "Monitor",
    sku: "MON-AOC-24G4",
    name: 'AOC 24G4 24" Full HD Fast IPS 180Hz Gaming',
    brand: "AOC",
    specifications:
      '23.8" 1920x1080 | Fast IPS 0.5ms MPRT | 180Hz | Height Adjustable Stand',
    purchase_price: 1890000,
    selling_price: 2190000,
    stock: 12,
    warranty_months: 36,
    image: "/images/products/MON-AOC-24G4.webp",
  },
  {
    category: "Laptop",
    sku: "LTP-LEN-LOQ15",
    name: "Lenovo LOQ 15IAX9 i5-12450HX RTX 4050 16GB/512GB",
    brand: "Lenovo",
    specifications:
      'Intel Core i5-12450HX | RTX 4050 6GB | 16GB DDR5 | 512GB NVMe | 15.6" FHD 144Hz',
    purchase_price: 11850000,
    selling_price: 12990000,
    stock: 3,
    warranty_months: 24,
    image: "/images/products/LTP-LEN-LOQ15.webp",
  },
  {
    category: "Periferal & Aksesoris",
    sku: "PER-LOG-GPXS2",
    name: "Logitech G PRO X Superlight 2 Wireless Gaming Mouse",
    brand: "Logitech",
    specifications:
      "HERO 2 32K Sensor | 60g Ultra-lightweight | LIGHTSPEED Wireless | USB-C",
    purchase_price: 1880000,
    selling_price: 2199000,
    stock: 13,
    warranty_months: 24,
    image: "/images/products/PER-LOG-GPXS2.png",
  },
  {
    category: "Periferal & Aksesoris",
    sku: "PER-KEY-K2PRO",
    name: "Keychron K2 Pro QMK/VIA Wireless Mechanical Keyboard",
    brand: "Keychron",
    specifications:
      "75% Layout | Hot-Swappable Keychron K Pro Red | PBT Keycaps | Mac/Win",
    purchase_price: 1290000,
    selling_price: 1550000,
    stock: 18,
    warranty_months: 12,
    image: "/images/products/PER-KEY-K2PRO.webp",
  },
];

function formatYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function formatDateIso(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function ensureUsers() {
  const { data: listData, error: listErr } =
    await supabase.auth.admin.listUsers({ perPage: 100 });
  if (listErr) throw listErr;
  const existingByEmail = new Map(listData.users.map((u) => [u.email, u]));
  const userIds = new Map();

  for (const u of SEED_USERS) {
    let authUser = existingByEmail.get(u.email);
    if (!authUser) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: u.email,
        password: "password",
        email_confirm: true,
        user_metadata: { name: u.name, role: u.role },
      });
      if (error) throw error;
      authUser = data.user;
    }
    const { error: upsertErr } = await supabase.from("users").upsert(
      {
        id: authUser.id,
        name: u.name,
        email: u.email,
        role: u.role,
        is_active: true,
      },
      { onConflict: "id" },
    );
    if (upsertErr) throw upsertErr;
    userIds.set(u.email, authUser.id);
  }
  return userIds;
}

async function run() {
  console.log("1/5 Menyiapkan user Supabase Auth & profil RBAC...");
  const userIds = await ensureUsers();

  console.log("2/5 Mengisi kategori...");
  const { error: catErr } = await supabase
    .from("categories")
    .upsert(CATEGORIES, { onConflict: "slug" });
  if (catErr) throw catErr;
  const { data: catRows, error: catFetchErr } = await supabase
    .from("categories")
    .select("*");
  if (catFetchErr) throw catFetchErr;
  const categoryByName = new Map(catRows.map((c) => [c.name, c.id]));

  console.log("3/5 Mengisi supplier...");
  const { data: existingSup } = await supabase
    .from("suppliers")
    .select("id, name");
  if (!existingSup || existingSup.length === 0) {
    const { error: supErr } = await supabase
      .from("suppliers")
      .insert(SUPPLIERS);
    if (supErr) throw supErr;
  }
  const { data: supRows, error: supFetchErr } = await supabase
    .from("suppliers")
    .select("*")
    .order("id");
  if (supFetchErr) throw supFetchErr;

  console.log("4/5 Mengisi 18 produk komponen komputer...");
  const productPayloads = PRODUCTS.map((p) => ({
    category_id: categoryByName.get(p.category),
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    specifications: p.specifications,
    purchase_price: p.purchase_price,
    selling_price: p.selling_price,
    stock: p.stock,
    warranty_months: p.warranty_months,
    image: p.image,
  }));
  const { error: prodErr } = await supabase
    .from("products")
    .upsert(productPayloads, { onConflict: "sku" });
  if (prodErr) throw prodErr;
  const { data: prodRows, error: prodFetchErr } = await supabase
    .from("products")
    .select("*");
  if (prodFetchErr) throw prodFetchErr;
  const productBySku = new Map(prodRows.map((p) => [p.sku, p]));

  console.log("5/5 Mengisi riwayat pembelian & penjualan awal...");
  const { count: purCount } = await supabase
    .from("purchases")
    .select("id", { count: "exact", head: true });
  if ((purCount ?? 0) === 0 && supRows.length >= 4) {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 86400000);
    const adminId = userIds.get("admin@tokokomputer.test");
    const gudangId = userIds.get("gudang@tokokomputer.test");

    const purchaseSeeds = [
      {
        invoice_number: `PO-${formatYmd(threeDaysAgo)}-001`,
        supplier_id: supRows[0].id,
        user_id: gudangId,
        purchase_date: formatDateIso(threeDaysAgo),
        notes: "Restock prosesor dan motherboard AM5",
        items: [
          { sku: "CPU-AMD-7800X3D", qty: 5 },
          { sku: "MOB-MSI-B650M", qty: 4 },
        ],
      },
      {
        invoice_number: `PO-${formatYmd(yesterday)}-001`,
        supplier_id: supRows[1].id,
        user_id: gudangId,
        purchase_date: formatDateIso(yesterday),
        notes: "Pengadaan RAM DDR5 dan SSD NVMe Gen4",
        items: [
          { sku: "RAM-COR-32D560", qty: 8 },
          { sku: "SSD-SAM-990P1T", qty: 10 },
        ],
      },
      {
        invoice_number: `PO-${formatYmd(now)}-001`,
        supplier_id: supRows[3].id,
        user_id: adminId,
        purchase_date: formatDateIso(now),
        notes: "Stok periferal gaming & monitor 180Hz",
        items: [
          { sku: "PER-LOG-GPXS2", qty: 6 },
          { sku: "MON-AOC-24G4", qty: 6 },
        ],
      },
    ];

    for (const po of purchaseSeeds) {
      const total = po.items.reduce(
        (s, it) => s + Number(productBySku.get(it.sku).purchase_price) * it.qty,
        0,
      );
      const { data: createdPo, error: poErr } = await supabase
        .from("purchases")
        .insert({
          invoice_number: po.invoice_number,
          supplier_id: po.supplier_id,
          user_id: po.user_id,
          purchase_date: po.purchase_date,
          total_amount: total,
          notes: po.notes,
        })
        .select("id")
        .single();
      if (poErr) throw poErr;

      const details = po.items.map((it) => {
        const prod = productBySku.get(it.sku);
        const cost = Number(prod.purchase_price);
        return {
          purchase_id: createdPo.id,
          product_id: prod.id,
          quantity: it.qty,
          unit_cost: cost,
          subtotal: cost * it.qty,
        };
      });
      const { error: detErr } = await supabase
        .from("purchase_details")
        .insert(details);
      if (detErr) throw detErr;
    }
  }

  const { count: saleCount } = await supabase
    .from("sales")
    .select("id", { count: "exact", head: true });
  if ((saleCount ?? 0) === 0) {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);
    const adminId = userIds.get("admin@tokokomputer.test");
    const kasirId = userIds.get("kasir@tokokomputer.test");
    const kasir2Id = userIds.get("kasir2@tokokomputer.test");

    const saleSeeds = [
      {
        invoice_code: `INV-${formatYmd(yesterday)}-001`,
        user_id: kasirId,
        customer_name: "Budi Santoso",
        payment_method: "transfer",
        created_at: new Date(yesterday.setHours(11, 20, 0, 0)).toISOString(),
        items: [
          { sku: "CPU-AMD-7800X3D", qty: 1, sn: "AMD-7800X3D-260911" },
          { sku: "MOB-MSI-B650M", qty: 1, sn: "MSI-B650M-882104" },
          { sku: "RAM-COR-32D560", qty: 1, sn: null },
        ],
      },
      {
        invoice_code: `INV-${formatYmd(yesterday)}-002`,
        user_id: kasir2Id,
        customer_name: "Pelanggan Umum",
        payment_method: "cash",
        paid_extra: 50000,
        created_at: new Date(yesterday.setHours(15, 45, 0, 0)).toISOString(),
        items: [
          { sku: "RAM-KNG-16D432", qty: 2, sn: null },
          { sku: "PSU-FSP-HV650", qty: 1, sn: null },
        ],
      },
      {
        invoice_code: `INV-${formatYmd(now)}-001`,
        user_id: kasirId,
        customer_name: "PT Kreasi Digital Indonesia",
        payment_method: "qris",
        created_at: new Date(new Date().setHours(10, 15, 0, 0)).toISOString(),
        items: [
          { sku: "MON-LG-27GP850", qty: 1, sn: "LG27GP-SN993812" },
          { sku: "PER-KEY-K2PRO", qty: 1, sn: null },
        ],
      },
      {
        invoice_code: `INV-${formatYmd(now)}-002`,
        user_id: kasirId,
        customer_name: "Rafi Ahmad Wijaya",
        payment_method: "cash",
        paid_extra: 60000,
        created_at: new Date(new Date().setHours(13, 30, 0, 0)).toISOString(),
        items: [
          { sku: "GPU-MSI-4060V2X", qty: 1, sn: "MSI4060-2026-4412" },
          { sku: "SSD-SAM-990P1T", qty: 1, sn: "SAMS990-77412" },
        ],
      },
      {
        invoice_code: `INV-${formatYmd(now)}-003`,
        user_id: adminId,
        customer_name: "Nadia Kusuma",
        payment_method: "transfer",
        created_at: new Date(new Date().setHours(16, 5, 0, 0)).toISOString(),
        items: [{ sku: "LTP-LEN-LOQ15", qty: 1, sn: "MP2Y98Q1" }],
      },
    ];

    for (const s of saleSeeds) {
      const total = s.items.reduce(
        (sum, it) =>
          sum + Number(productBySku.get(it.sku).selling_price) * it.qty,
        0,
      );
      const paid =
        s.payment_method === "cash" ? total + (s.paid_extra ?? 0) : total;
      const change = paid - total;

      const { data: createdSale, error: sErr } = await supabase
        .from("sales")
        .insert({
          invoice_code: s.invoice_code,
          user_id: s.user_id,
          customer_name: s.customer_name,
          total_price: total,
          paid_amount: paid,
          change_amount: change,
          payment_method: s.payment_method,
          created_at: s.created_at,
          updated_at: s.created_at,
        })
        .select("id")
        .single();
      if (sErr) throw sErr;

      const details = s.items.map((it) => {
        const prod = productBySku.get(it.sku);
        const unitPrice = Number(prod.selling_price);
        const unitCost = Number(prod.purchase_price);
        return {
          sale_id: createdSale.id,
          product_id: prod.id,
          quantity: it.qty,
          unit_price: unitPrice,
          unit_cost: unitCost,
          subtotal: unitPrice * it.qty,
          serial_number: it.sn,
        };
      });
      const { error: detErr } = await supabase
        .from("sale_details")
        .insert(details);
      if (detErr) throw detErr;
    }
  }

  console.log("Seeding Supabase selesai!");
  console.log("Akun awal (password: password):");
  for (const u of SEED_USERS) {
    console.log(` - ${u.role.padEnd(6)} : ${u.email}`);
  }
}

run().catch((err) => {
  console.error("Gagal melakukan seed:", err);
  process.exit(1);
});
