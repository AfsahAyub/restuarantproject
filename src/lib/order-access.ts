
import { headers } from "next/headers";
import { auth, pool } from "@/lib/better-auth";

export async function canManageOrders() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return false;
    }

    const userId = session.user.id;
    const role = session.user.role;

    if (role === "admin") {
      return true;
    }

    if (role === "waiter") {
      const result = await pool.query(
        `SELECT is_active
         FROM public.staff_profiles
         WHERE user_id = $1
         LIMIT 1`,
        [userId]
      );

      return result.rows[0]?.is_active === true;
    }

    return false;
  } catch (error) {
    console.error("Order permission verification error:", error);
    return false;
  }
}
