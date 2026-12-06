
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function SignOutPage() {
  const router = useRouter();

  useEffect(() => {
    async function signOut() {
      await authClient.signOut();
      router.replace("/login");
    }

    signOut();
  }, [router]);

  return (
    <main className="min-h-screen bg-[#100d0b] flex items-center justify-center text-white">
      Signing out securely...
    </main>
  );
}
