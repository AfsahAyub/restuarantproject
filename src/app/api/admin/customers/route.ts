import { NextResponse } from "next/server";
import { pool } from "@/lib/better-auth";
import { getAdminSession } from "@/lib/admin-access";
import { getLoyalty } from "@/lib/loyalty";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  try {
    const customers = await pool.query(
      `SELECT u.id, u.name, u.email,
              COUNT(o.id)::int AS total_orders,
              COUNT(o.id) FILTER (WHERE o.status = 'Completed')::int AS completed_orders,
              COALESCE(SUM(o.total) FILTER (WHERE o.status = 'Completed'), 0) AS total_spent,
              MAX(o.created_at) AS last_order_at
       FROM public."user" u
       JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY total_orders DESC, last_order_at DESC`
    );

    const favourites = await pool.query(
      `SELECT DISTINCT ON (user_id) user_id, item_name, qty
       FROM (
         SELECT o.user_id, oi.item_name, SUM(oi.quantity)::int AS qty
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         GROUP BY o.user_id, oi.item_name
       ) t
       ORDER BY user_id, qty DESC`
    );

    const favouriteMap = new Map<string, string>();
    for (const row of favourites.rows) {
      favouriteMap.set(row.user_id, row.item_name);
    }

    const result = customers.rows.map((row) => {
      const info = getLoyalty(row.completed_orders);
      return {
        ...row,
        total_spent: Number(row.total_spent),
        level: info.level,
        discount_percent: info.discountPercent,
        favourite: favouriteMap.get(row.id) ?? null,
      };
    });

    return NextResponse.json({ customers: result });
  } catch (error) {
    console.error("Customers list error:", error);
    return NextResponse.json(
      { message: "Unable to load customers." },
      { status: 500 }
    );
  }
}