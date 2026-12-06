import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, pool } from "@/lib/better-auth";
import { canManageOrders } from "@/lib/order-access";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    if (!(await canManageOrders())) {
      return NextResponse.json(
        { message: "Unauthorized. Admin or waiter access required." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!/^\d+$/.test(id) || /^0+$/.test(id)) {
      return NextResponse.json(
        { message: "Invalid order ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (body.status !== "Completed") {
      return NextResponse.json(
        { message: "Only Completed status is allowed." },
        { status: 400 }
      );
    }

    const session = await auth.api.getSession({
      headers: await headers(),
    });
    const userId = session?.user?.id;
    const role = session?.user?.role;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const result = await client.query(
        `UPDATE orders
         SET status = 'Completed'
         WHERE id = $1 AND status = 'Pending'
         RETURNING id, status`,
        [id]
      );

      if (result.rows.length === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { message: "Order not found or already completed." },
          { status: 404 }
        );
      }

      if (role === "waiter" && userId) {
        await client.query(
          `INSERT INTO public.order_completion_history
             (order_id, waiter_user_id, completed_at)
           VALUES ($1, $2, now())`,
          [id, userId]
        );
      }

      await client.query("COMMIT");

      return NextResponse.json({
        success: true,
        message: "Order marked as completed.",
        order: result.rows[0],
      });
    } catch (dbError) {
      await client.query("ROLLBACK");
      throw dbError;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Order status update error:", error);

    return NextResponse.json(
      { message: "Unable to update order status." },
      { status: 500 }
    );
  }
}