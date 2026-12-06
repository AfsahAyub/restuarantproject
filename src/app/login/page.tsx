
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
    const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    const type = new URLSearchParams(window.location.search).get("type");
    setIsStaff(type === "staff");
  }, []);
      async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const result = await authClient.signIn.email({
        email,
        password,
      });

      if (result.error) {
        setMessage(result.error.message || "Login failed.");
        return;
      }

      setMessage("Login successful! Redirecting...");

      let destination = "/";
      try {
        const meResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const me = await meResponse.json();

        if (me.role === "waiter") {
          destination = "/waiter";
        } else if (me.role === "admin") {
          destination = "/admin";
        }
      } catch {
        destination = "/";
      }

      router.push(destination);
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#100d0b] flex items-center justify-center px-5 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-[#b9955b]/30 bg-[#1b1612] p-8 shadow-2xl">
        <Link
          href="/"
          className="text-sm text-[#c7a46b] hover:text-white"
        >
          ← Back to Zestique
        </Link>

        <div className="mt-8 text-center">
          <p className="text-sm tracking-[0.35em] text-[#c7a46b]">
            ZESTIQUE
          </p>

                    <h1 className="mt-4 text-3xl font-semibold">
            {isStaff ? "Staff Login" : "Customer Login"}
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            {isStaff
              ? "For administrators and waiters only."
              : "Login to continue to your account."}
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
              className="w-full rounded-lg border border-[#594735] bg-[#100d0b] px-4 py-3 text-white outline-none focus:border-[#c7a46b]"
            />
          </div>

                    <div>
            <label className="mb-2 block text-sm text-gray-300">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full rounded-lg border border-[#594735] bg-[#100d0b] px-4 py-3 pr-12 text-white outline-none focus:border-[#c7a46b]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c7a46b] hover:text-white"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <line x1="3" y1="3" x2="21" y2="21" />}
                </svg>
              </button>
            </div>
          </div>

          {message && (
            <p className="rounded-lg bg-[#2b2119] px-4 py-3 text-sm text-[#e2c18b]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#c7a46b] px-4 py-3 font-semibold text-[#17110b] transition hover:bg-[#dfbd83] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Logging In..." : "Login"}
          </button>
        </form>

              {!isStaff && (
          <p className="mt-6 text-center text-sm text-gray-400">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#c7a46b] hover:text-white"
            >
              Register
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
