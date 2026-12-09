import { formatRupiah } from "@/lib/format";

export interface DailyRevenuePoint {
  date: string;
  label: string;
  revenue: number;
  transactions: number;
}

interface RevenueChartProps {
  data: DailyRevenuePoint[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Tren Penjualan 7 Hari Terakhir
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ringkasan omzet harian berdasarkan transaksi POS
          </p>
        </div>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
          WIB (UTC+7)
        </span>
      </div>

      <div className="grid grid-cols-7 items-end gap-2 sm:gap-4" style={{ height: 196 }}>
        {data.map((point) => {
          const pct = Math.max(
            point.revenue > 0 ? Math.round((point.revenue / maxRevenue) * 100) : 4,
            4,
          );

          return (
            <div
              key={point.date}
              className="group relative flex h-full flex-col items-center justify-end gap-2"
            >
              {/* Hover tooltip */}
              <div className="pointer-events-none absolute -top-2 z-10 hidden -translate-y-full rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-[11px] text-white shadow-lg group-hover:block dark:bg-slate-800">
                <p className="font-mono font-semibold tabular-nums">
                  {formatRupiah(point.revenue)}
                </p>
                <p className="text-slate-300 tabular-nums">
                  {point.transactions} transaksi
                </p>
              </div>

              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className={`w-full max-w-[38px] rounded-t-lg transition-all duration-300 ${
                    point.revenue > 0
                      ? "bg-blue-600 group-hover:bg-blue-500 dark:bg-blue-500 dark:group-hover:bg-blue-400"
                      : "bg-slate-200 dark:bg-slate-800"
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <div className="text-center">
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {point.label}
                </p>
                <p className="font-mono text-[10px] text-slate-400 tabular-nums dark:text-slate-500">
                  {point.transactions}x
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
