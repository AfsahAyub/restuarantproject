
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    const dishes = await sql`
      SELECT id, name, category, description, detail, price, image_url
      FROM public.menu_items
      WHERE is_available = TRUE
      ORDER BY id ASC
    `;

    return NextResponse.json(dishes);
  } catch (error) {
    console.error("Fetch menu error:", error);

    return NextResponse.json(
      { message: "Unable to load menu." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { message: "Unauthorized access." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, category, description, detail, price } = body;
    const image_url =
      typeof body.image_url === "string" && body.image_url.trim()
        ? body.image_url.trim()
        : null;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof detail !== "string" ||
      !detail.trim() ||
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      (image_url !== null &&
        (!image_url.startsWith("https://") || image_url.length > 2048))
    ) {
      return NextResponse.json(
        { message: "Please provide valid dish details." },
        { status: 400 }
      );
    }

    const result = await sql`
      INSERT INTO public.menu_items
        (name, category, description, detail, price, image_url)
      VALUES
        (
          ${name.trim()},
          ${category.trim()},
          ${description.trim()},
          ${detail.trim()},
          ${Number(price)},
          ${image_url}
        )
      RETURNING id, name, category, description, detail, price, image_url
    `;

    return NextResponse.json(
      {
        success: true,
        message: "Dish added successfully.",
        dish: result[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Add dish error:", error);

    return NextResponse.json(
      { message: "Unable to add dish." },
      { status: 500 }
    );
  }
}
