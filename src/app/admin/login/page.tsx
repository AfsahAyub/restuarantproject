"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function AdminLogin() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await authClient.signIn.email({
        email,
        password,
      });

      if (result.error) {
        setError(result.error.message || "Login failed.");
        return;
      }

      const session = await fetch("/api/auth/me", {
        cache: "no-store",
      });
      const data = await session.json();

      if (!data.isAdmin) {
        await authClient.signOut();
        setError("This account does not have admin access.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#17120f] px-5 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#b8955a]/30 bg-[#211a15] p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <p className="mb-3 text-sm tracking-[0.35em] text-[#c9a66b]">
            ZESTIQUE
          </p>
          <h1 className="text-3xl font-serif text-[#f5ead8]">
            Admin Login
          </h1>
          <p className="mt-3 text-sm text-[#b9a995]">
            Sign in to manage your restaurant.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-[#e6d8c5]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter admin email"
              autoComplete="username"
              required
              className="w-full rounded-lg border border-[#66513c] bg-[#17120f] px-4 py-3 text-white outline-none focus:border-[#c9a66b]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-[#e6d8c5]">
              Password
            </label>
            <div className="flex overflow-hidden rounded-lg border border-[#66513c] bg-[#17120f] focus-within:border-[#c9a66b]">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                required
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-4 text-[#c9a66b] hover:text-white"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#b8955a] px-4 py-3 font-semibold tracking-wider text-[#17120f] transition hover:bg-[#d0b078] disabled:opacity-60"
          >
            {loading ? "PLEASE WAIT..." : "LOGIN"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-[#938273]">
          Zestique Restaurant · Admin Panel
        </p>
      </div>
    </main>
  );
}
