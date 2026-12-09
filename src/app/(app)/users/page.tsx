import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { UsersManager } from "@/components/UsersManager";
import type { UserProfile } from "@/types/database";

export const metadata = {
  title: "Kelola Pengguna",
};

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const actor = await requireStaff("admin");
  const supabase = await createClient();

  const { data } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <UsersManager
      initialUsers={(data ?? []) as UserProfile[]}
      currentUserId={actor.id}
    />
  );
}
