import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";
import { getLoyalty } from "@/lib/loyalty";
type CartItem = {
  menuItemId: number;
  quantity: number;
};

export async function POST(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json(
      { message: "Please login before placing an order." },
      { status: 401 }
    );
  }

  if (session.user.role !== "customer") {
    return NextResponse.json(
      { message: "Only customers can place orders." },
      { status: 403 }
    );
  }

  let client;
  let transactionStarted = false;

  try {
    const body = await request.json();

    const customerName = String(body.customerName || "").trim();
    const phone = String(body.phone || "").trim();
    const deliveryAddress = String(body.deliveryAddress || "").trim();
    const customerEmail = String(session.user.email || "").trim();

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { message: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!phone || phone.length < 7 || phone.length > 25) {
      return NextResponse.json(
        { message: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    if (!deliveryAddress || deliveryAddress.length < 10) {
      return NextResponse.json(
        { message: "Please enter your complete delivery address." },
        { status: 400 }
      );
    }

    if (!customerEmail) {
      return NextResponse.json(
        { message: "Your account email could not be verified. Please login again." },
        { status: 400 }
      );
    }

    const items: CartItem[] = body.items;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "Your cart is empty." },
        { status: 400 }
      );
    }

    const quantities = new Map<number, number>();

    for (const item of items) {
      const id = Number(item.menuItemId);
      const quantity = Number(item.quantity);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        return NextResponse.json(
          { message: "Invalid cart item or quantity." },
          { status: 400 }
        );
      }

      quantities.set(
        id,
        (quantities.get(id) || 0) + quantity
      );
    }

    const menuIds = Array.from(quantities.keys());

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const menuResult = await client.query(
      `SELECT id, name, price, is_available
       FROM menu_items
       WHERE id = ANY($1::bigint[])`,
      [menuIds]
    );

    if (menuResult.rows.length !== menuIds.length) {
      throw new Error("One or more menu items no longer exist.");
    }

    let total = 0;

    const orderItems = menuResult.rows.map((dish) => {
      if (dish.is_available === false) {
        throw new Error(`${dish.name} is currently unavailable.`);
      }

      const quantity = quantities.get(Number(dish.id))!;
      const price = Number(dish.price);

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("Invalid menu item price.");
      }

      total += price * quantity;

      return {
        menuItemId: dish.id,
        name: dish.name,
        price,
        quantity,
      };
    });

      const completedResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM orders
       WHERE user_id = $1 AND status = 'Completed'`,
      [session.user.id]
    );

    const loyalty = getLoyalty(completedResult.rows[0].count);
    const discountPercent = loyalty.discountPercent;
    const discountAmount = Math.round(total * discountPercent) / 100;
    const finalTotal = total - discountAmount;

    const orderResult = await client.query(
      `INSERT INTO orders
       (
         user_id,
         customer_name,
         customer_email,
         phone,
         delivery_address,
         total,
         discount_percent,
         discount_amount,
         status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pending')
       RETURNING id`,
      [
        session.user.id,
        customerName,
        customerEmail,
        phone,
        deliveryAddress,
        finalTotal,
        discountPercent,
        discountAmount,
      ]
    );

    const orderId = orderResult.rows[0].id;

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items
         (order_id, menu_item_id, item_name, quantity, unit_price)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          orderId,
          item.menuItemId,
          item.name,
          item.quantity,
          item.price,
        ]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        message: "Your order has been placed successfully!",
        orderId,
        total,
        status: "Pending",
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Order creation error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to place your order.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}