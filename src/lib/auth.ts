import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { UserProfile, UserRole } from "@/types/database";
import { forbidden, redirect } from "next/navigation";

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<UserProfile>();

  return profile ?? null;
}

export async function requireStaff(...allowedRoles: UserRole[]): Promise<UserProfile> {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }

  const profile = await getCurrentUser();
  if (!profile) {
    redirect("/login");
  }

  if (!profile.is_active) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login?error=inactive");
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(profile.role)) {
    forbidden();
  }

  return profile;
}
