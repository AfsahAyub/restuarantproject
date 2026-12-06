import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";
import { getLoyalty } from "@/lib/loyalty";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    return NextResponse.json({ message: "Please login." }, { status: 401 });
  }

  try {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM orders
       WHERE user_id = $1 AND status = 'Completed'`,
      [session.user.id]
    );

    return NextResponse.json(getLoyalty(result.rows[0].count));
  } catch (error) {
    console.error("Loyalty error:", error);
    return NextResponse.json(
      { message: "Unable to load loyalty details." },
      { status: 500 }
    );
  }
}