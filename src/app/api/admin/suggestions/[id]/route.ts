import { NextResponse } from "next/server";
import { pool } from "@/lib/better-auth";
import { getAdminSession } from "@/lib/admin-access";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 });
  }

  let body: { status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  if (body.status !== "New" && body.status !== "Reviewed") {
    return NextResponse.json({ message: "Invalid status." }, { status: 400 });
  }

  try {
    const result = await pool.query(
      `UPDATE public.suggestions SET status = $1 WHERE id = $2`,
      [body.status, id]
    );
    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Suggestion not found." }, { status: 404 });
    }
    return NextResponse.json({ message: "Suggestion updated." });
  } catch (error) {
    console.error("Suggestion update error:", error);
    return NextResponse.json(
      { message: "Unable to update suggestion." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 });
  }

  try {
    await pool.query(`DELETE FROM public.suggestions WHERE id = $1`, [id]);
    return NextResponse.json({ message: "Suggestion deleted." });
  } catch (error) {
    console.error("Suggestion delete error:", error);
    return NextResponse.json(
      { message: "Unable to delete suggestion." },
      { status: 500 }
    );
  }
}