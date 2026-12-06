import { headers } from "next/headers";
import { auth } from "@/lib/better-auth";

export async function isAdmin() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    return session?.user?.role === "admin";
  } catch (error) {
    console.error("Admin verification error:", error);
    return false;
  }
}