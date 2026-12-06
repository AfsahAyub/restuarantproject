
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import {
  verifySession,
  verifyPassword,
  hashPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("zestique_session")?.value;

    if (!token || !(await verifySession(token))) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please login again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string" ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return NextResponse.json(
        { success: false, message: "All password fields are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, message: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: "New passwords do not match." },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, message: "New password must be different from current password." },
        { status: 400 }
      );
    }

    const username = process.env.AUTH_USERNAME;

    if (!username) {
      throw new Error("Admin username is missing.");
    }

    const credentials = await sql`
      SELECT password_hash
      FROM admin_credentials
      WHERE username = ${username}
      LIMIT 1
    `;

    if (
      credentials.length === 0 ||
      !(await verifyPassword(currentPassword, credentials[0].password_hash))
    ) {
      return NextResponse.json(
        { success: false, message: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(newPassword);

    await sql`
      UPDATE admin_credentials
      SET password_hash = ${newHash},
          updated_at = CURRENT_TIMESTAMP
      WHERE username = ${username}
    `;

    return NextResponse.json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Change password API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to change password." },
      { status: 500 }
    );
  }
}
