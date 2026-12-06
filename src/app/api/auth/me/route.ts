import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/better-auth";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    const role = session?.user?.role ?? null;

    return NextResponse.json({
      isAdmin: role === "admin",
      role,
    });
  } catch (error) {
    console.error("Session verification error:", error);

    return NextResponse.json(
      { isAdmin: false, role: null },
      { status: 500 }
    );
  }
}