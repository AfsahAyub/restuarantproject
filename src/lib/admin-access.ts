import { headers } from "next/headers";
import { auth } from "@/lib/better-auth";

export async function getAdminSession() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (session?.user?.role === "admin") {
      return session;
    }

    return null;
  } catch (error) {
    console.error("Admin verification error:", error);
    return null;
  }
}