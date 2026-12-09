import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LOW_STOCK_THRESHOLD } from "@/lib/format";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();
  const supabase = await createClient();

  const { count: lowStockCount } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .lte("stock", LOW_STOCK_THRESHOLD);

  return (
    <AppShell user={user} lowStockCount={lowStockCount ?? 0}>
      {children}
    </AppShell>
  );
}
