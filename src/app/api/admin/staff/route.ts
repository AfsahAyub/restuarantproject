import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";
import { getAdminSession } from "@/lib/admin-access";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role,
              u."createdAt" AS created_at,
              p.staff_code, p.is_active,
              p.require_password_change, p.last_login_at
       FROM public."user" u
       LEFT JOIN public.staff_profiles p ON p.user_id = u.id
       WHERE u.role = 'waiter'
       ORDER BY u."createdAt" DESC`
    );

    return NextResponse.json({ staff: result.rows });
  } catch (error) {
    console.error("Staff list error:", error);
    return NextResponse.json(
      { message: "Unable to load staff." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  let body: { name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const name = (body.name || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (!name || !email.includes("@") || password.length < 8) {
    return NextResponse.json(
      { message: "Name, valid email and a password of 8+ characters are required." },
      { status: 400 }
    );
  }

  try {
    const existing = await pool.query(
      `SELECT 1 FROM public."user" WHERE lower(email) = $1 LIMIT 1`,
      [email]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Better Auth creates the user and hashes the password itself.
    const created = await auth.api.signUpEmail({
      body: { name, email, password },
    });
    const newUserId = created.user.id;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE public."user" SET role = 'waiter' WHERE id = $1`,
        [newUserId]
      );

      let staffCode = "";
      for (let i = 0; i < 5; i++) {
        const candidate = `STF-${Math.floor(100000 + Math.random() * 900000)}`;
        const taken = await client.query(
          `SELECT 1 FROM public.staff_profiles WHERE staff_code = $1`,
          [candidate]
        );
        if (taken.rows.length === 0) {
          staffCode = candidate;
          break;
        }
      }
      if (!staffCode) throw new Error("Could not generate staff code.");

      await client.query(
        `INSERT INTO public.staff_profiles
           (user_id, staff_code, is_active, require_password_change, created_by)
         VALUES ($1, $2, true, true, $3)`,
        [newUserId, staffCode, admin.user.id]
      );

      await client.query(
        `INSERT INTO public.staff_activity_logs
           (actor_user_id, target_user_id, action, details)
         VALUES ($1, $2, 'staff_created', $3::jsonb)`,
        [admin.user.id, newUserId, JSON.stringify({ email, staffCode })]
      );

      // Remove the auto-created session so the new waiter must log in normally.
      await client.query(`DELETE FROM public.session WHERE "userId" = $1`, [
        newUserId,
      ]);

      await client.query("COMMIT");

      return NextResponse.json(
        { message: "Waiter account created.", staffCode },
        { status: 201 }
      );
    } catch (dbError) {
      await client.query("ROLLBACK");
      throw dbError;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Create staff error:", error);
    return NextResponse.json(
      { message: "Unable to create staff account." },
      { status: 500 }
    );
  }
}