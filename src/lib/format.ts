import type { PaymentMethod, UserRole } from "@/types/database";

export const LOW_STOCK_THRESHOLD = 5;

export function formatRupiah(amount: number | string | null | undefined, withPrefix = true): string {
  const numeric = Number(amount ?? 0);
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(Number.isFinite(numeric) ? numeric : 0));

  return withPrefix ? `Rp ${formatted}` : formatted;
}

export function formatIndoDate(value: string | Date | null | undefined, withTime = false): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(date);
}

export function getJakartaDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export function getJakartaMonthStartString(date = new Date()): string {
  const today = getJakartaDateString(date);
  return `${today.slice(0, 8)}01`;
}

export function roleLabel(role: UserRole | string): string {
  switch (role) {
    case "admin":
      return "Admin";
    case "kasir":
      return "Kasir";
    case "gudang":
      return "Staf Gudang";
    default:
      return role;
  }
}

export function paymentMethodLabel(method: PaymentMethod | string): string {
  switch (method) {
    case "cash":
      return "Tunai (Cash)";
    case "transfer":
      return "Transfer Bank";
    case "qris":
      return "QRIS";
    default:
      return method.toUpperCase();
  }
}

export function stockStatus(stock: number): "out" | "low" | "available" {
  if (stock <= 0) return "out";
  if (stock <= LOW_STOCK_THRESHOLD) return "low";
  return "available";
}

export function warrantyLabel(months: number): string {
  if (months <= 0) return "Tanpa Garansi";
  if (months % 12 === 0) {
    const years = Math.floor(months / 12);
    return `${months} Bulan (${years} Tahun)`;
  }
  return `${months} Bulan`;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "kategori"
  );
}
