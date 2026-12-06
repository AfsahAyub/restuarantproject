import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";

export async function GET(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json(
      { message: "Please login." },
      { status: 401 }
    );
  }

  try {
    const result = await pool.query(
      `SELECT customer_name, phone, delivery_address
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [session.user.id]
    );

    return NextResponse.json({ details: result.rows[0] ?? null });
  } catch (error) {
    console.error("Last details error:", error);
    return NextResponse.json(
      { message: "Unable to load saved details." },
      { status: 500 }
    );
  }
}