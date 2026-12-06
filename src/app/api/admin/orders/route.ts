import { NextResponse } from "next/server";
import { pool } from "@/lib/better-auth";
import { canManageOrders } from "@/lib/order-access";
import { getLoyalty } from "@/lib/loyalty";

export async function GET() {
  try {
    if (!(await canManageOrders())) {
      return NextResponse.json(
        { message: "Unauthorized. Admin or waiter access required." },
        { status: 401 }
      );
    }

    const result = await pool.query(
      `SELECT
          o.id,
          o.user_id,
          o.customer_name,
          o.customer_email,
          o.phone,
          o.delivery_address,
          o.total,
          o.discount_percent,
          o.discount_amount,
          o.status,
          o.created_at,
          COALESCE(
            json_agg(
              json_build_object(
                'id', oi.id,
                'menuItemId', oi.menu_item_id,
                'name', oi.item_name,
                'quantity', oi.quantity,
                'unitPrice', oi.unit_price
              )
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::json
          ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       GROUP BY o.id
       ORDER BY o.created_at DESC`
    );

    const counts = await pool.query(
      `SELECT user_id,
              COUNT(*)::int AS total_orders,
              COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_orders
       FROM orders
       GROUP BY user_id`
    );

    const countMap = new Map<string, { total_orders: number; completed_orders: number }>();
    for (const row of counts.rows) {
      countMap.set(row.user_id, {
        total_orders: row.total_orders,
        completed_orders: row.completed_orders,
      });
    }

    const orders = result.rows.map((row) => {
      const stats = countMap.get(row.user_id);
      const completed = stats?.completed_orders ?? 0;
      return {
        ...row,
        total_orders: stats?.total_orders ?? 0,
        completed_orders: completed,
        customer_level: getLoyalty(completed).level,
      };
    });

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Orders fetch error:", error);

    return NextResponse.json(
      { message: "Unable to load orders." },
      { status: 500 }
    );
  }
}