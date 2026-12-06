import { NextResponse } from "next/server";
import { pool } from "@/lib/better-auth";
import { getAdminSession } from "@/lib/admin-access";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, email, category, message, status, created_at
       FROM public.suggestions
       ORDER BY created_at DESC
       LIMIT 200`
    );
    return NextResponse.json({ suggestions: result.rows });
  } catch (error) {
    console.error("Suggestions list error:", error);
    return NextResponse.json(
      { message: "Unable to load suggestions." },
      { status: 500 }
    );
  }
}