
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const result = await sql`
      SELECT id, name, price
      FROM public.menu_items
      ORDER BY id
    `;

    return NextResponse.json({
      success: true,
      message: "Database connected successfully!",
      totalDishes: result.length,
      dishes: result,
    });
  } catch (error) {
    console.error("DATABASE TEST ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unknown database error",
      },
      { status: 500 }
    );
  }
}
