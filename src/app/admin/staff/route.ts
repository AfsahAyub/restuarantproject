
import { NextResponse } from "next/server";
import { pool } from "@/lib/better-auth";
import { isAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    const adminAccess = await isAdmin();

    if (!adminAccess) {
      return NextResponse.json(
        { message: "Unauthorized. Admin access required." },
        { status: 403 }
      );
    }

    const result = await pool.query(
      `SELECT
         sp.user_id,
         sp.staff_code,
         sp.is_active,
         sp.require_password_change,
         sp.last_login_at,
         sp.created_at,
         u.name,
         u.email,
         u.role
       FROM public.staff_profiles sp
       INNER JOIN public."user" u
         ON u.id = sp.user_id
       WHERE u.role = 'waiter'
       ORDER BY sp.created_at ASC`
    );

    return NextResponse.json({
      staff: result.rows,
    });
  } catch (error) {
    console.error("Staff listing error:", error);

    return NextResponse.json(
      { message: "Unable to load staff records." },
      { status: 500 }
    );
  }
}
