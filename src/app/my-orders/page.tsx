"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getLoyalty } from "@/lib/loyalty";
type OrderItem = {
  menuItemId: number | string | null;
  name: string;
  quantity: number;
  unitPrice: number | string;
};

type Order = {
  id: number | string;
  total: number | string;
  status: string;
  created_at: string;
    discount_percent?: number | string | null;
  discount_amount?: number | string | null;
  items: OrderItem[];
};

type Dish = {
  id: number | string;
  name: string;
  price: number | string;
};

type CartLine = {
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
};

export default function MyOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [showCartLink, setShowCartLink] = useState(false);

  async function loadOrders(silent = false) {
    try {
      const response = await fetch("/api/orders/my", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load orders.");
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    }
  }

  useEffect(() => {
    async function start() {
      try {
        const sessionResponse = await fetch("/api/auth/get-session", {
          cache: "no-store",
        });
        const sessionData = await sessionResponse.json();

        if (!sessionData?.user) {
          router.replace("/login");
          return;
        }
        if (sessionData.user.role !== "customer") {
          router.replace("/");
          return;
        }

        setCustomerName(String(sessionData.user.name || ""));
        await loadOrders();
      } catch {
        setError("Unable to load your account. Please login again.");
      } finally {
        setLoading(false);
      }
    }

    void start();

    // Live status: refresh quietly every 20 seconds
    const timer = setInterval(() => {
      void loadOrders(true);
    }, 20000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function formatPrice(amount: number | string) {
    return `Rs. ${Number(amount).toLocaleString("en-PK")}`;
  }

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);

    const counts = new Map<
      string,
      { name: string; menuItemId: number | string | null; qty: number }
    >();
    for (const order of orders) {
      for (const item of order.items || []) {
        const key = item.name;
        const existing = counts.get(key);
        if (existing) {
          existing.qty += item.quantity;
        } else {
          counts.set(key, {
            name: item.name,
            menuItemId: item.menuItemId,
            qty: item.quantity,
          });
        }
      }
    }

    let favourite: { name: string; menuItemId: number | string | null; qty: number } | null =
      null;
    for (const entry of counts.values()) {
      if (!favourite || entry.qty > favourite.qty) favourite = entry;
    }

       const completedCount = orders.filter(
      (order) => order.status.toLowerCase() === "completed"
    ).length;
    const info = getLoyalty(completedCount);
    const level = info.level;
    const nextText =
      info.discountPercent > 0
        ? `${info.discountPercent}% off on every order. ${info.nextText}`
        : info.nextText;

    return { totalOrders, totalSpent, favourite, level, nextText };
  }, [orders]);

  async function addToCart(
    lines: { menuItemId: number | string | null; name: string; quantity: number }[],
    key: string
  ) {
    try {
      setBusyKey(key);
      setError("");
      setNotice("");
      setShowCartLink(false);

      const menuResponse = await fetch("/api/menu", { cache: "no-store" });
      const menuData = await menuResponse.json();
      if (!menuResponse.ok || !Array.isArray(menuData)) {
        throw new Error("Menu could not be loaded. Please try again.");
      }

      const menu = new Map<number, Dish>();
      for (const dish of menuData as Dish[]) {
        menu.set(Number(dish.id), dish);
      }

      let cart: CartLine[] = [];
      try {
        const saved = localStorage.getItem("zestique-cart");
        const parsed = saved ? JSON.parse(saved) : [];
        if (Array.isArray(parsed)) {
          cart = parsed
            .map((item) => ({
              menuItemId: Number(item.menuItemId ?? item.id),
              name: String(item.name ?? ""),
              price: Number(item.price),
              quantity: Number(item.quantity),
            }))
            .filter(
              (item) =>
                Number.isSafeInteger(item.menuItemId) &&
                item.menuItemId > 0 &&
                item.name &&
                Number.isFinite(item.price) &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0
            );
        }
      } catch {
        cart = [];
      }

      const skipped: string[] = [];

      for (const line of lines) {
        const id = Number(line.menuItemId);
        const dish = menu.get(id);

        if (!Number.isSafeInteger(id) || !dish) {
          skipped.push(line.name);
          continue;
        }

        const existing = cart.find((item) => item.menuItemId === id);
        if (existing) {
          existing.quantity += line.quantity;
          existing.price = Number(dish.price);
        } else {
          cart.push({
            menuItemId: id,
            name: dish.name,
            price: Number(dish.price),
            quantity: line.quantity,
          });
        }
      }

      localStorage.setItem("zestique-cart", JSON.stringify(cart));

      if (skipped.length === lines.length) {
        setError("These dishes are no longer on the menu: " + skipped.join(", "));
        return;
      }

      if (skipped.length > 0) {
        setNotice(
          "Added to your cart. Not available anymore: " + skipped.join(", ")
        );
        setShowCartLink(true);
        return;
      }

      router.push("/cart");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add to cart.");
    } finally {
      setBusyKey("");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#100d0b] flex items-center justify-center text-white">
        Loading your orders...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#100d0b] px-5 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="text-sm tracking-widest text-[#c9a36a] hover:text-white"
        >
          ← BACK TO MENU
        </Link>

        <h1 className="mt-8 text-4xl font-serif text-[#e2c08c]">My Orders</h1>
        <p className="mt-2 text-sm text-gray-400">
          Welcome{customerName ? `, ${customerName.split(" ")[0]}` : ""}. Your
          order history and quick reorder.
        </p>

        {error && (
          <p className="mt-6 rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        {notice && (
          <p className="mt-6 rounded-lg border border-green-900 bg-green-950/30 p-3 text-sm text-green-300">
            {notice}{" "}
            {showCartLink && (
              <Link href="/cart" className="font-bold underline">
                View cart
              </Link>
            )}
          </p>
        )}

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#55432e] bg-[#1b1511] p-5">
            <p className="text-xs tracking-widest text-gray-400">TOTAL ORDERS</p>
            <p className="mt-2 text-3xl font-serif text-[#e2c08c]">
              {stats.totalOrders}
            </p>
          </div>
          <div className="rounded-2xl border border-[#55432e] bg-[#1b1511] p-5">
            <p className="text-xs tracking-widest text-gray-400">TOTAL SPENT</p>
            <p className="mt-2 text-3xl font-serif text-[#e2c08c]">
              {formatPrice(stats.totalSpent)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#c9a36a] bg-[#1b1511] p-5">
            <p className="text-xs tracking-widest text-gray-400">YOUR LEVEL</p>
            <p className="mt-2 text-3xl font-serif text-[#e2c08c]">
              {stats.level}
            </p>
            <p className="mt-1 text-xs text-gray-400">{stats.nextText}</p>
          </div>
        </section>

        {stats.favourite && (
          <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#55432e] bg-[#1b1511] p-5">
            <div>
              <p className="text-xs tracking-widest text-gray-400">
                YOUR FAVOURITE DISH
              </p>
              <p className="mt-1 text-xl font-serif text-[#e2c08c]">
                {stats.favourite.name}
              </p>
              <p className="text-xs text-gray-400">
                Ordered {stats.favourite.qty} time(s) so far
              </p>
            </div>
            <button
              type="button"
              disabled={busyKey === "usual"}
              onClick={() =>
                void addToCart(
                  [
                    {
                      menuItemId: stats.favourite!.menuItemId,
                      name: stats.favourite!.name,
                      quantity: 1,
                    },
                  ],
                  "usual"
                )
              }
              className="rounded-full bg-[#c9a36a] px-6 py-3 text-sm font-bold tracking-widest text-[#17110c] hover:bg-[#e0bd86] disabled:opacity-50"
            >
              {busyKey === "usual" ? "ADDING..." : "ADD MY USUAL"}
            </button>
          </section>
        )}

        <h2 className="mt-10 text-2xl font-serif text-[#e2c08c]">
          Order History
        </h2>

        {orders.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-[#55432e] bg-[#1b1511] p-10 text-center">
            <p className="text-gray-300">You have not placed any orders yet.</p>
            <Link
              href="/#menu"
              className="mt-6 inline-block rounded-full bg-[#c9a36a] px-8 py-3 font-semibold text-[#17110c]"
            >
              EXPLORE MENU
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {orders.map((order) => {
              const completed = order.status.toLowerCase() === "completed";
              return (
                <article
                  key={String(order.id)}
                  className="rounded-2xl border border-[#55432e] bg-[#1b1511] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#55432e] pb-4">
                    <div>
                      <p className="text-xs tracking-widest text-[#c9a36a]">
                        ORDER #{String(order.id)}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {new Date(order.created_at).toLocaleString("en-PK")}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-4 py-1 text-xs font-bold ${
                        completed
                          ? "border-green-700/60 text-green-300"
                          : "border-yellow-700/60 text-yellow-300"
                      }`}
                    >
                      {completed ? "Completed" : "Pending"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2">
                    {(order.items || []).map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between gap-4 text-sm text-gray-300"
                      >
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span>
                          {formatPrice(Number(item.unitPrice) * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#55432e] pt-4">
                                        <div>
                      {Number(order.discount_amount || 0) > 0 && (
                        <p className="mb-1 text-xs text-green-400">
                          Loyalty discount ({Number(order.discount_percent)}%): − {formatPrice(Number(order.discount_amount))}
                        </p>
                      )}
                      <p className="text-xs text-gray-400">Order Total</p>
                      <p className="text-xl font-serif text-[#e2c08c]">
                        {formatPrice(order.total)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === String(order.id)}
                      onClick={() =>
                        void addToCart(
                          (order.items || []).map((item) => ({
                            menuItemId: item.menuItemId,
                            name: item.name,
                            quantity: item.quantity,
                          })),
                          String(order.id)
                        )
                      }
                      className="rounded-full border border-[#c9a36a] px-6 py-3 text-sm font-bold tracking-widest text-[#e2c08c] hover:bg-[#c9a36a] hover:text-[#17110c] disabled:opacity-50"
                    >
                      {busyKey === String(order.id) ? "ADDING..." : "ORDER AGAIN"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-gray-500">
          Order status updates automatically every 20 seconds.
        </p>
      </div>
    </main>
  );
}