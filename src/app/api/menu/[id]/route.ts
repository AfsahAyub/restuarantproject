
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { message: "Unauthorized access." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const { name, category, description, detail, price } = body;
    const image_url =
      typeof body.image_url === "string" && body.image_url.trim()
        ? body.image_url.trim()
        : null;

    if (
      !/^\d+$/.test(id) ||
      typeof name !== "string" || !name.trim() ||
      typeof category !== "string" || !category.trim() ||
      typeof description !== "string" || !description.trim() ||
      typeof detail !== "string" || !detail.trim() ||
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
      UPDATE public.menu_items
      SET
        name = ${name.trim()},
        category = ${category.trim()},
        description = ${description.trim()},
        detail = ${detail.trim()},
        price = ${Number(price)},
        image_url = ${image_url}
      WHERE id = ${id}
      RETURNING id, name, category, description, detail, price, image_url
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { message: "Dish not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Dish updated successfully.",
      dish: result[0],
    });
  } catch (error) {
    console.error("Update dish error:", error);

    return NextResponse.json(
      { message: "Unable to update dish." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { message: "Unauthorized access." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!/^\d+$/.test(id) || /^0+$/.test(id)) {
      return NextResponse.json(
        { message: "Invalid dish ID." },
        { status: 400 }
      );
    }

    const result = await sql`
      DELETE FROM public.menu_items
      WHERE id = ${id}
      RETURNING id
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { message: "Dish not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Dish deleted successfully.",
    });
  } catch (error) {
    console.error("Delete dish error:", error);

    return NextResponse.json(
      { message: "Unable to delete dish." },
      { status: 500 }
    );
  }
}
