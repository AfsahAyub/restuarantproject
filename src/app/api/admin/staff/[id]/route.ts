import { NextResponse } from "next/server";
import { auth, pool } from "@/lib/better-auth";
import { getAdminSession } from "@/lib/admin-access";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;

  let body: { action?: string; password?: string; name?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  try {
    const target = await pool.query(
      `SELECT id, name, email FROM public."user" WHERE id = $1 AND role = 'waiter' LIMIT 1`,
      [id]
    );
    if (target.rows.length === 0) {
      return NextResponse.json({ message: "Waiter not found." }, { status: 404 });
    }
    const current = target.rows[0];

    if (body.action === "update_details") {
      const name = (body.name || "").trim();
      const email = (body.email || "").trim().toLowerCase();

      if (!name || !email.includes("@")) {
        return NextResponse.json(
          { message: "A name and a valid email are required." },
          { status: 400 }
        );
      }

      const duplicate = await pool.query(
        `SELECT 1 FROM public."user" WHERE lower(email) = $1 AND id <> $2 LIMIT 1`,
        [email, id]
      );
      if (duplicate.rows.length > 0) {
        return NextResponse.json(
          { message: "Another account already uses this email." },
          { status: 409 }
        );
      }

      await pool.query(
        `UPDATE public."user"
         SET name = $1, email = $2, "updatedAt" = now()
         WHERE id = $3`,
        [name, email, id]
      );

      // If the email changed, the waiter must log in again with the new email.
      if (email !== String(current.email).toLowerCase()) {
        await pool.query(`DELETE FROM public.session WHERE "userId" = $1`, [id]);
      }

      await pool.query(
        `INSERT INTO public.staff_activity_logs
           (actor_user_id, target_user_id, action, details)
         VALUES ($1, $2, 'staff_updated', $3::jsonb)`,
        [
          admin.user.id,
          id,
          JSON.stringify({
            old: { name: current.name, email: current.email },
            new: { name, email },
          }),
        ]
      );

      return NextResponse.json({ message: "Staff details updated." });
    }

    if (body.action === "deactivate" || body.action === "activate") {
      const active = body.action === "activate";

      const updated = await pool.query(
        `UPDATE public.staff_profiles
         SET is_active = $1, updated_at = now()
         WHERE user_id = $2`,
        [active, id]
      );
      if (updated.rowCount === 0) {
        return NextResponse.json(
          { message: "This waiter has no staff profile yet." },
          { status: 409 }
        );
      }

      if (!active) {
        await pool.query(`DELETE FROM public.session WHERE "userId" = $1`, [id]);
      }

      await pool.query(
        `INSERT INTO public.staff_activity_logs
           (actor_user_id, target_user_id, action, details)
         VALUES ($1, $2, $3, '{}'::jsonb)`,
        [admin.user.id, id, active ? "staff_activated" : "staff_deactivated"]
      );

      return NextResponse.json({
        message: active ? "Account activated." : "Account deactivated.",
      });
    }

    if (body.action === "reset_password") {
      const password = body.password || "";
      if (password.length < 8) {
        return NextResponse.json(
          { message: "Password must be at least 8 characters." },
          { status: 400 }
        );
      }

      const ctx = await auth.$context;
      const hash = await ctx.password.hash(password);

      const updated = await pool.query(
        `UPDATE public.account
         SET password = $1, "updatedAt" = now()
         WHERE "userId" = $2 AND "providerId" = 'credential'`,
        [hash, id]
      );
      if (updated.rowCount === 0) {
        return NextResponse.json(
          { message: "No password login found for this account." },
          { status: 409 }
        );
      }

      await pool.query(
        `UPDATE public.staff_profiles
         SET require_password_change = true, updated_at = now()
         WHERE user_id = $1`,
        [id]
      );
      await pool.query(`DELETE FROM public.session WHERE "userId" = $1`, [id]);
      await pool.query(
        `INSERT INTO public.staff_activity_logs
           (actor_user_id, target_user_id, action, details)
         VALUES ($1, $2, 'password_reset', '{}'::jsonb)`,
        [admin.user.id, id]
      );

      return NextResponse.json({ message: "Password reset successfully." });
    }

    return NextResponse.json({ message: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("Staff update error:", error);
    return NextResponse.json(
      { message: "Unable to update staff account." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;

  try {
    const target = await pool.query(
      `SELECT id, name, email FROM public."user" WHERE id = $1 AND role = 'waiter' LIMIT 1`,
      [id]
    );
    if (target.rows.length === 0) {
      return NextResponse.json({ message: "Waiter not found." }, { status: 404 });
    }
    const member = target.rows[0];

    const history = await pool.query(
      `SELECT 1 FROM public.order_completion_history WHERE waiter_user_id = $1 LIMIT 1`,
      [id]
    );
    if (history.rows.length > 0) {
      return NextResponse.json(
        {
          message:
            "This waiter has completed orders, so the account cannot be deleted. Please deactivate it instead.",
        },
        { status: 409 }
      );
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(`DELETE FROM public.session WHERE "userId" = $1`, [id]);
      await client.query(`DELETE FROM public.account WHERE "userId" = $1`, [id]);
      await client.query(`DELETE FROM public.staff_profiles WHERE user_id = $1`, [id]);
      await client.query(`DELETE FROM public."user" WHERE id = $1`, [id]);
      await client.query("COMMIT");
    } catch (dbError) {
      await client.query("ROLLBACK");
      if ((dbError as { code?: string }).code === "23503") {
        return NextResponse.json(
          {
            message:
              "This account has linked records, so it cannot be deleted. Please deactivate it instead.",
          },
          { status: 409 }
        );
      }
      throw dbError;
    } finally {
      client.release();
    }

    // Audit entry (best effort: the deleted user no longer exists).
    try {
      await pool.query(
        `INSERT INTO public.staff_activity_logs
           (actor_user_id, target_user_id, action, details)
         VALUES ($1, NULL, 'staff_deleted', $2::jsonb)`,
        [
          admin.user.id,
          JSON.stringify({ deletedUserId: id, name: member.name, email: member.email }),
        ]
      );
    } catch (logError) {
      console.error("Delete audit log failed:", logError);
    }

    return NextResponse.json({ message: "Staff account deleted." });
  } catch (error) {
    console.error("Staff delete error:", error);
    return NextResponse.json(
      { message: "Unable to delete staff account." },
      { status: 500 }
    );
  }
}