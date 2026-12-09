import { stockStatus } from "@/lib/format";

interface StockBadgeProps {
  stock: number;
  showCount?: boolean;
}

const STATUS_CONFIG = {
  available: {
    label: "Tersedia",
    badge:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900",
    dot: "bg-emerald-500",
  },
  low: {
    label: "Menipis",
    badge:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900",
    dot: "bg-amber-500",
  },
  out: {
    label: "Habis",
    badge:
      "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-900",
    dot: "bg-red-500",
  },
} as const;

export function StockBadge({ stock, showCount = true }: StockBadgeProps) {
  const status = stockStatus(stock);
  const cfg = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset tabular-nums ${cfg.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {showCount ? `${stock} · ${cfg.label}` : cfg.label}
    </span>
  );
}
