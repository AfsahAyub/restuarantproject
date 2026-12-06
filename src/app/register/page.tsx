"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function EyeIcon({ off }: { off: boolean }) {
  return (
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
      {off && <line x1="3" y1="3" x2="21" y2="21" />}
    </svg>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
      });

      if (result.error) {
        setMessage(result.error.message || "Registration failed.");
        return;
      }

      setMessage("Account created successfully! Redirecting...");
      router.push("/");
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
            Create Account
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Join us and enjoy your favorite meals.
          </p>
        </div>

        <form onSubmit={handleRegister} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your name"
              autoComplete="name"
              required
              className="w-full rounded-lg border border-[#594735] bg-[#100d0b] px-4 py-3 text-white outline-none focus:border-[#c7a46b]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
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
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-lg border border-[#594735] bg-[#100d0b] px-4 py-3 pr-12 text-white outline-none focus:border-[#c7a46b]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c7a46b] hover:text-white"
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter password again"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-lg border border-[#594735] bg-[#100d0b] px-4 py-3 pr-12 text-white outline-none focus:border-[#c7a46b]"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((current) => !current)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c7a46b] hover:text-white"
              >
                <EyeIcon off={showConfirm} />
              </button>
            </div>
            {confirmPassword && password !== confirmPassword && (
              <p className="mt-2 text-xs text-red-400">
                Passwords do not match.
              </p>
            )}
            {confirmPassword && password === confirmPassword && (
              <p className="mt-2 text-xs text-green-400">
                Passwords match.
              </p>
            )}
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
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#c7a46b] hover:text-white"
          >
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}