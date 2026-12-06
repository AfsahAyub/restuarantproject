import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";

export async function GET(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ message: "Please login." }, { status: 401 });
  }

  try {
    const result = await pool.query(
            `SELECT o.id, o.total, o.status, o.created_at,
              o.discount_percent, o.discount_amount,
              COALESCE(
                json_agg(
                  json_build_object(
                    'menuItemId', oi.menu_item_id,
                    'name', oi.item_name,
                    'quantity', oi.quantity,
                    'unitPrice', oi.unit_price
                  )
                  ORDER BY oi.item_name
                ) FILTER (WHERE oi.order_id IS NOT NULL),
                '[]'::json
              ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT 50`,
      [session.user.id]
    );

    return NextResponse.json({ orders: result.rows });
  } catch (error) {
    console.error("My orders error:", error);
    return NextResponse.json(
      { message: "Unable to load your orders." },
      { status: 500 }
    );
  }
}