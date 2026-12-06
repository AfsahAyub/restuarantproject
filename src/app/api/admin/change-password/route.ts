import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";
import { getAdminSession } from "@/lib/admin-access";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { message: "Unauthorized. Please login again." },
      { status: 401 }
    );
  }

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const currentPassword = body.currentPassword || "";
  const newPassword = body.newPassword || "";

  if (newPassword.length < 8) {
    return NextResponse.json(
      { message: "New password must be at least 8 characters." },
      { status: 400 }
    );
  }
  if (currentPassword === newPassword) {
    return NextResponse.json(
      { message: "New password must be different from the current password." },
      { status: 400 }
    );
  }

  try {
    const ctx = await auth.$context;

    const account = await pool.query(
      `SELECT id, password FROM public.account
       WHERE "userId" = $1 AND "providerId" = 'credential'
       LIMIT 1`,
      [admin.user.id]
    );

    if (account.rows.length === 0 || !account.rows[0].password) {
      return NextResponse.json(
        { message: "No password login found for this account." },
        { status: 409 }
      );
    }

    const valid = await ctx.password.verify({
      hash: account.rows[0].password,
      password: currentPassword,
    });
    if (!valid) {
      return NextResponse.json(
        { message: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const newHash = await ctx.password.hash(newPassword);
    await pool.query(
      `UPDATE public.account SET password = $1, "updatedAt" = now() WHERE id = $2`,
      [newHash, account.rows[0].id]
    );

    return NextResponse.json({ message: "Password changed successfully." });
  } catch (error) {
    console.error("Admin change password error:", error);
    return NextResponse.json(
      { message: "Unable to change password." },
      { status: 500 }
    );
  }
}