-- Opsional: Seed Master Kategori, Supplier, dan Produk langsung via SQL Editor
-- (Untuk seeding lengkap termasuk user Auth & histori transaksi, gunakan: npm run seed)

INSERT INTO public.categories (name, slug) VALUES
    ('Processor', 'processor'),
    ('GPU / VGA', 'gpu-vga'),
    ('RAM', 'ram'),
    ('SSD & Storage', 'ssd-storage'),
    ('Motherboard', 'motherboard'),
    ('Power Supply', 'power-supply'),
    ('Monitor', 'monitor'),
    ('Laptop', 'laptop'),
    ('Periferal & Aksesoris', 'periferal-aksesoris')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.suppliers (name, phone, address)
SELECT v.name, v.phone, v.address
FROM (VALUES
    ('PT Megacom Distribusi Nusantara', '0812-8890-1122', 'Mangga Dua Mall Lt. 4 Blok A No. 18, Jakarta Pusat'),
    ('CV Surya Tech Jaya', '0813-9901-4455', 'Harco Mangga Dua Plaza Blok B2 No. 7, Jakarta'),
    ('PT Nusantara Komputindo Abadi', '0821-7765-3300', 'Ruko Orion Dusit Blok C No. 12, Jakarta Barat'),
    ('IndoGaming Peripheral Supply', '0856-4432-9910', 'Jl. Jend. Sudirman Kav. 45, Tangerang Selatan')
) AS v(name, phone, address)
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.name = v.name);

INSERT INTO public.products (category_id, sku, name, brand, specifications, purchase_price, selling_price, stock, warranty_months, image)
SELECT c.id, v.sku, v.name, v.brand, v.specs, v.buy, v.sell, v.stock, v.warranty, v.image
FROM (VALUES
    ('Processor', 'CPU-AMD-7800X3D', 'AMD Ryzen 7 7800X3D 8-Core 16-Thread AM5', 'AMD', 'Socket AM5 | 8 Cores / 16 Threads | Base 4.2GHz / Boost 5.0GHz | 96MB L3 3D V-Cache', 5850000, 6450000, 9, 36, '/images/products/CPU-AMD-7800X3D.webp'),
    ('Processor', 'CPU-INT-14600K', 'Intel Core i5-14600K LGA1700 Box', 'Intel', 'Socket LGA1700 | 14 Cores (6P+8E) / 20 Threads | Boost up to 5.3GHz | DDR4/DDR5', 4550000, 5090000, 4, 36, '/images/products/CPU-INT-14600K.jpg'),
    ('GPU / VGA', 'GPU-ASUS-4070S', 'ASUS Dual GeForce RTX 4070 Super OC 12GB GDDR6X', 'ASUS', '12GB GDDR6X | 192-bit | Boost 2550MHz | Dual Axial-Tech Fan | PCIe 4.0', 9800000, 10850000, 3, 36, '/images/products/GPU-ASUS-4070S.png'),
    ('GPU / VGA', 'GPU-MSI-4060V2X', 'MSI GeForce RTX 4060 Ventus 2X Black OC 8GB', 'MSI', '8GB GDDR6 | 128-bit | DLSS 3 | 1x HDMI 2.1a, 3x DisplayPort 1.4a', 4650000, 5190000, 11, 36, '/images/products/GPU-MSI-4060V2X.jpg'),
    ('GPU / VGA', 'GPU-SAP-7800XT', 'Sapphire Pulse Radeon RX 7800 XT 16GB GDDR6', 'Sapphire', '16GB GDDR6 | 256-bit | RDNA 3 | Dual-X Cooling | 2x HDMI, 2x DP', 8100000, 8950000, 0, 24, '/images/products/GPU-SAP-7800XT.jpg'),
    ('RAM', 'RAM-COR-32D560', 'Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz', 'Corsair', 'DDR5 6000MT/s | CL36 | Intel XMP 3.0 & AMD EXPO | 10-Zone Dynamic RGB', 1780000, 2050000, 14, 60, '/images/products/RAM-COR-32D560.webp'),
    ('RAM', 'RAM-KNG-16D432', 'Kingston Fury Beast 16GB (2x8GB) DDR4 3200MHz', 'Kingston', 'DDR4 3200MT/s | CL16 | Low-Profile Heat Spreader | Intel XMP Ready', 620000, 750000, 24, 60, '/images/products/RAM-KNG-16D432.jpg'),
    ('SSD & Storage', 'SSD-SAM-990P1T', 'Samsung 990 PRO NVMe M.2 SSD 1TB PCIe 4.0', 'Samsung', 'M.2 2280 | PCIe 4.0 x4 NVMe 2.0 | Read 7450 MB/s | Write 6900 MB/s', 1520000, 1790000, 16, 60, '/images/products/SSD-SAM-990P1T.jpg'),
    ('SSD & Storage', 'SSD-WD-SN770-1T', 'WD Black SN770 1TB NVMe Gen4 SSD', 'Western Digital', 'M.2 2280 | PCIe Gen4 | Read 5150 MB/s | Write 4900 MB/s', 1120000, 1325000, 5, 60, '/images/products/SSD-WD-SN770-1T.jpg'),
    ('Motherboard', 'MOB-MSI-B650M', 'MSI MAG B650M Mortar WiFi AM5 Micro-ATX', 'MSI', 'Socket AM5 | DDR5 up to 7600MHz | 2x M.2 Gen4 | Wi-Fi 6E & 2.5G LAN', 3150000, 3590000, 8, 36, '/images/products/MOB-MSI-B650M.png'),
    ('Motherboard', 'MOB-GB-B760M', 'Gigabyte B760M AORUS Elite AX DDR5 LGA1700', 'Gigabyte', 'LGA1700 | 12+1+1 Twin Hybrid VRM | Wi-Fi 6E | USB-C 20Gbps', 2750000, 3150000, 6, 36, '/images/products/MOB-GB-B760M.png'),
    ('Power Supply', 'PSU-COR-RM750E', 'Corsair RM750e 750W 80+ Gold Full Modular ATX 3.0', 'Corsair', '750W | 80+ Gold | ATX 3.0 & PCIe 5.0 12VHPWR | Zero RPM Fan Mode', 1580000, 1850000, 10, 84, '/images/products/PSU-COR-RM750E.png'),
    ('Power Supply', 'PSU-FSP-HV650', 'FSP HV PRO 650W 80+ Bronze Non-Modular', 'FSP', '650W | 80+ Bronze | DC-to-DC Circuit Design | 120mm Quiet Fan', 760000, 890000, 15, 36, '/images/products/PSU-FSP-HV650.jpg'),
    ('Monitor', 'MON-LG-27GP850', 'LG UltraGear 27GP850-B 27" QHD Nano IPS 165Hz', 'LG', '27" 2560x1440 QHD | Nano IPS 1ms GtG | 165Hz (OC 180Hz) | G-Sync Compatible', 4650000, 5250000, 4, 36, '/images/products/MON-LG-27GP850.jpg'),
    ('Monitor', 'MON-AOC-24G4', 'AOC 24G4 24" Full HD Fast IPS 180Hz Gaming', 'AOC', '23.8" 1920x1080 | Fast IPS 0.5ms MPRT | 180Hz | Height Adjustable Stand', 1890000, 2190000, 12, 36, '/images/products/MON-AOC-24G4.webp'),
    ('Laptop', 'LTP-LEN-LOQ15', 'Lenovo LOQ 15IAX9 i5-12450HX RTX 4050 16GB/512GB', 'Lenovo', 'Intel Core i5-12450HX | RTX 4050 6GB | 16GB DDR5 | 512GB NVMe | 15.6" FHD 144Hz', 11850000, 12990000, 3, 24, '/images/products/LTP-LEN-LOQ15.webp'),
    ('Periferal & Aksesoris', 'PER-LOG-GPXS2', 'Logitech G PRO X Superlight 2 Wireless Gaming Mouse', 'Logitech', 'HERO 2 32K Sensor | 60g Ultra-lightweight | LIGHTSPEED Wireless | USB-C', 1880000, 2199000, 13, 24, '/images/products/PER-LOG-GPXS2.png'),
    ('Periferal & Aksesoris', 'PER-KEY-K2PRO', 'Keychron K2 Pro QMK/VIA Wireless Mechanical Keyboard', 'Keychron', '75% Layout | Hot-Swappable Keychron K Pro Red | PBT Keycaps | Mac/Win', 1290000, 1550000, 18, 12, '/images/products/PER-KEY-K2PRO.webp')
) AS v(cat, sku, name, brand, specs, buy, sell, stock, warranty, image)
JOIN public.categories c ON c.name = v.cat
ON CONFLICT (sku) DO NOTHING;
