"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Tags,
  Truck,
  PackagePlus,
  BarChart3,
  FileSpreadsheet,
  Boxes,
  Users,
  LogOut,
  Menu,
  X,
  Cpu,
  ChevronRight,
} from "lucide-react";
import type { UserProfile, UserRole } from "@/types/database";
import { roleLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";

interface NavItem {
  label: string;
  href: string;
  roles: UserRole[];
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Utama",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        roles: ["admin", "kasir", "gudang"],
        icon: LayoutDashboard,
      },
      {
        label: "Terminal Kasir (POS)",
        href: "/pos",
        roles: ["admin", "kasir"],
        icon: ShoppingCart,
      },
      {
        label: "Riwayat Penjualan",
        href: "/sales",
        roles: ["admin", "kasir"],
        icon: Receipt,
      },
    ],
  },
  {
    title: "Inventaris & Pengadaan",
    items: [
      {
        label: "Katalog Produk",
        href: "/products",
        roles: ["admin", "kasir", "gudang"],
        icon: Package,
      },
      {
        label: "Kategori Hardware",
        href: "/categories",
        roles: ["admin", "kasir", "gudang"],
        icon: Tags,
      },
      {
        label: "Data Supplier",
        href: "/suppliers",
        roles: ["admin", "gudang"],
        icon: Truck,
      },
      {
        label: "Stok Masuk (PO)",
        href: "/purchases",
        roles: ["admin", "gudang"],
        icon: PackagePlus,
      },
    ],
  },
  {
    title: "Laporan & Sistem",
    items: [
      {
        label: "Laporan Penjualan",
        href: "/reports/sales",
        roles: ["admin"],
        icon: BarChart3,
      },
      {
        label: "Laporan Pembelian",
        href: "/reports/purchases",
        roles: ["admin", "gudang"],
        icon: FileSpreadsheet,
      },
      {
        label: "Laporan Stok & Valuasi",
        href: "/reports/inventory",
        roles: ["admin", "gudang"],
        icon: Boxes,
      },
      {
        label: "Kelola Pengguna",
        href: "/users",
        roles: ["admin"],
        icon: Users,
      },
    ],
  },
];

interface AppShellProps {
  user: UserProfile;
  lowStockCount?: number;
  children: React.ReactNode;
}

export function AppShell({
  user,
  lowStockCount = 0,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isPosRoute = pathname === "/pos" || pathname.startsWith("/pos/");

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  const isActivePath = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/products") {
      return pathname === "/products" || pathname.startsWith("/products/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const roleBadgeColor =
    user.role === "admin"
      ? "bg-blue-500/15 text-blue-300 ring-blue-500/30"
      : user.role === "gudang"
        ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
        : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/30">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">
              TechStore POS
            </p>
            <p className="text-[11px] font-medium text-slate-400">
              Sistem Toko Komputer
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Tutup Menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) =>
            item.roles.includes(user.role),
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.title}
              </p>
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActivePath(item.href);
                  const showLowStockBadge =
                    item.href === "/products" && lowStockCount > 0;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                          : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3 truncate">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? "text-white"
                              : "text-slate-400 group-hover:text-slate-200"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showLowStockBadge && (
                        <span
                          className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                          title={`${lowStockCount} produk stok menipis (<= 5)`}
                        >
                          {lowStockCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom user card */}
      <div className="border-t border-slate-800 p-3">
        <div className="rounded-xl bg-slate-800/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate text-xs text-slate-400">{user.email}</p>
            </div>
            <span
              className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${roleBadgeColor}`}
            >
              {roleLabel(user.role)}
            </span>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/40 hover:bg-red-950/40 hover:text-red-300 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? "Keluar..." : "Keluar dari Sistem"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop fixed 256px sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Buka Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="hidden sm:inline">TechStore POS</span>
              <ChevronRight className="hidden h-3.5 w-3.5 sm:inline" />
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {roleLabel(user.role)}
              </span>
              {lowStockCount > 0 && (
                <Link
                  href="/products?low_stock=1"
                  className="ml-2 hidden items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200 hover:bg-amber-100 sm:inline-flex dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  <span className="tabular-nums">{lowStockCount}</span> Stok
                  Menipis
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {(user.role === "admin" || user.role === "kasir") &&
              !isPosRoute && (
                <Link
                  href="/pos"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Buka Kasir (POS)</span>
                  <span className="sm:hidden">POS</span>
                </Link>
              )}
            <ThemeToggle />
          </div>
        </header>

        <main
          className={
            isPosRoute
              ? "flex-1 p-3 sm:p-4"
              : "mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8"
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
