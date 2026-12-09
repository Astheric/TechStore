import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

const VALID_ROLES: UserRole[] = ["admin", "kasir", "gudang"];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getCurrentUser();
  if (!actor) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  if (actor.role !== "admin") {
    return NextResponse.json(
      { error: "Hanya Administrator yang dapat mengubah data pengguna." },
      { status: 403 },
    );
  }

  const { id } = await params;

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
  const role = body.role;
  const isActive = body.is_active;

  if (!name || !email) {
    return NextResponse.json(
      { error: "Nama dan email wajib diisi." },
      { status: 400 },
    );
  }
  if (!role || !VALID_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "Peran (role) tidak valid." },
      { status: 400 },
    );
  }
  if (password && password.length < 8) {
    return NextResponse.json(
      { error: "Kata sandi baru minimal 8 karakter." },
      { status: 400 },
    );
  }

  // Self-protection: admin cannot demote or deactivate own account
  if (actor.id === id) {
    if (role !== "admin") {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan role akun Anda sendiri." },
        { status: 400 },
      );
    }
    if (isActive === false) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
        { status: 400 },
      );
    }
  }

  try {
    const admin = createAdminClient();

    const authUpdate: {
      email: string;
      password?: string;
      user_metadata: { name: string; role: UserRole };
    } = {
      email,
      user_metadata: { name, role },
    };

    if (password) {
      authUpdate.password = password;
    }

    const { error: authError } = await admin.auth.admin.updateUserById(
      id,
      authUpdate,
    );

    if (authError) {
      return NextResponse.json(
        { error: authError.message || "Gagal memperbarui akun Auth pengguna." },
        { status: 400 },
      );
    }

    const { data: updatedProfile, error: profileError } = await admin
      .from("users")
      .update({
        name,
        email,
        role,
        is_active: isActive ?? true,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (profileError || !updatedProfile) {
      return NextResponse.json(
        { error: profileError?.message || "Gagal menyimpan profil pengguna." },
        { status: 400 },
      );
    }

    return NextResponse.json({ user: updatedProfile });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "SUPABASE_SERVICE_ROLE_KEY diperlukan untuk mengubah user.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getCurrentUser();
  if (!actor) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  if (actor.role !== "admin") {
    return NextResponse.json(
      { error: "Hanya Administrator yang dapat menghapus pengguna." },
      { status: 403 },
    );
  }

  const { id } = await params;

  if (actor.id === id) {
    return NextResponse.json(
      { error: "Anda tidak dapat menghapus akun Anda sendiri." },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();

    const [{ count: salesCount }, { count: purchasesCount }] = await Promise.all(
      [
        admin
          .from("sales")
          .select("id", { count: "exact", head: true })
          .eq("user_id", id),
        admin
          .from("purchases")
          .select("id", { count: "exact", head: true })
          .eq("user_id", id),
      ],
    );

    if ((salesCount ?? 0) > 0 || (purchasesCount ?? 0) > 0) {
      return NextResponse.json(
        {
          error:
            "Pengguna memiliki riwayat transaksi penjualan/pembelian. Gunakan status Non-Aktif alih-alih menghapus.",
        },
        { status: 409 },
      );
    }

    const { error: deleteProfileError } = await admin
      .from("users")
      .delete()
      .eq("id", id);

    if (deleteProfileError) {
      return NextResponse.json(
        { error: deleteProfileError.message },
        { status: 400 },
      );
    }

    const { error: deleteAuthError } = await admin.auth.admin.deleteUser(id);
    if (deleteAuthError) {
      return NextResponse.json(
        { error: deleteAuthError.message },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "SUPABASE_SERVICE_ROLE_KEY diperlukan untuk menghapus user.",
      },
      { status: 500 },
    );
  }
}
