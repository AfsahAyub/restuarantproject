
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSession, hashPassword, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return NextResponse.json(
        { success: false, message: "Username and password are required." },
        { status: 400 }
      );
    }

    const adminUsername = process.env.AUTH_USERNAME;
    const adminPassword = process.env.AUTH_PASSWORD;

    if (!adminUsername || !adminPassword) {
      throw new Error("Initial admin credentials are missing.");
    }

    // Initialize the database credential on the first login.
    const initialHash = await hashPassword(adminPassword);

    await sql`
      INSERT INTO admin_credentials (username, password_hash)
      VALUES (${adminUsername}, ${initialHash})
      ON CONFLICT (username) DO NOTHING
    `;

    // Always verify against the database credential.
    const credentials = await sql`
      SELECT password_hash
      FROM admin_credentials
      WHERE username = ${adminUsername}
      LIMIT 1
    `;

    if (
      username !== adminUsername ||
      credentials.length === 0 ||
      !(await verifyPassword(password, credentials[0].password_hash))
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid username or password." },
        { status: 401 }
      );
    }

    const token = await createSession();
    const cookieStore = await cookies();

    cookieStore.set("zestique_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return NextResponse.json({
      success: true,
      message: "Login successful.",
    });
  } catch (error) {
    console.error("Login API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to process login." },
      { status: 500 }
    );
  }
}
