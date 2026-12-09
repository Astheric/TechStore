import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

const VALID_ROLES: UserRole[] = ["admin", "kasir", "gudang"];

export async function POST(request: Request) {
  const actor = await getCurrentUser();
  if (!actor) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  if (actor.role !== "admin") {
    return NextResponse.json(
      { error: "Hanya Administrator yang dapat menambah pengguna." },
      { status: 403 },
    );
  }

  let body: {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
    is_active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format JSON tidak valid." },
      { status: 400 },
    );
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const role = body.role ?? "kasir";
  const isActive = body.is_active ?? true;

  if (!name || !email) {
    return NextResponse.json(
      { error: "Nama dan email wajib diisi." },
      { status: 400 },
    );
  }
  if (!VALID_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Peran (role) tidak valid." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Kata sandi minimal 8 karakter." },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();

    const { data: createdAuth, error: authError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, role },
      });

    if (authError || !createdAuth.user) {
      const message =
        authError?.message.toLowerCase().includes("already")
          ? "Alamat email sudah terdaftar."
          : authError?.message || "Gagal membuat akun Auth pengguna.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { data: insertedProfile, error: profileError } = await admin
      .from("users")
      .insert({
        id: createdAuth.user.id,
        name,
        email,
        role,
        is_active: Boolean(isActive),
      })
      .select("*")
      .single();

    if (profileError || !insertedProfile) {
      await admin.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json(
        {
          error:
            profileError?.message || "Gagal menyimpan profil pengguna ke database.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json({ user: insertedProfile }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Konfigurasi SUPABASE_SERVICE_ROLE_KEY diperlukan untuk membuat user.",
      },
      { status: 500 },
    );
  }
}
