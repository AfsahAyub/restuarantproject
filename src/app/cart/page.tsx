"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type CartItem = {
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
};

export default function CartPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [message, setMessage] = useState("");

  const [userId, setUserId] = useState("");
  const [detailsReady, setDetailsReady] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [loyalty, setLoyalty] = useState<{
    level: string;
    discountPercent: number;
    nextText: string;
  } | null>(null);
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("zestique-cart");
      setCart(savedCart ? JSON.parse(savedCart) : []);
    } catch {
      setCart([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function loadCustomerDetails() {
      try {
        const response = await fetch("/api/auth/get-session", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!data?.user) {
          router.replace("/login");
          return;
        }

        if (data.user.role !== "customer") {
          router.replace("/");
          return;
        }

        const uid = String(data.user.id || "");
        setUserId(uid);
        setCustomerName(data.user.name || "");
        setCustomerEmail(data.user.email || "");

        let savedName = "";
        let savedPhone = "";
        let savedAddress = "";

        // 1) Details from the customer's previous order
        try {
          const detailsResponse = await fetch("/api/orders/last-details", {
            cache: "no-store",
          });

          if (detailsResponse.ok) {
            const detailsData = await detailsResponse.json();

            if (detailsData?.details) {
              savedName = detailsData.details.customer_name || "";
              savedPhone = detailsData.details.phone || "";
              savedAddress = detailsData.details.delivery_address || "";
            }
          }
        } catch (err) {
          console.error("Saved details error:", err);
        }

        // 2) If there is no previous order, use the draft saved in this browser
        if (!savedPhone && !savedAddress) {
          try {
            const draft = localStorage.getItem(`zestique-details-${uid}`);

            if (draft) {
              const parsed = JSON.parse(draft);
              savedName = savedName || String(parsed.name || "");
              savedPhone = String(parsed.phone || "");
              savedAddress = String(parsed.address || "");
            }
          } catch {
            // ignore a damaged draft
          }
        }

        if (savedName) setCustomerName(savedName);
        if (savedPhone) setPhone(savedPhone);
        if (savedAddress) setDeliveryAddress(savedAddress);
        if (savedPhone || savedAddress) setAutoFilled(true);

        setDetailsReady(true);
      } catch (error) {
        console.error("Customer details error:", error);
        setMessage("Unable to load your account details. Please login again.");
      } finally {
        setProfileLoading(false);
      }
    }

    loadCustomerDetails();
  }, [router]);

  // Save what the customer types, so it is ready next time
  useEffect(() => {
    if (!userId || !detailsReady) return;

    try {
      localStorage.setItem(
        `zestique-details-${userId}`,
        JSON.stringify({
          name: customerName,
          phone,
          address: deliveryAddress,
        })
      );
    } catch {
      // ignore storage problems
    }
  }, [userId, detailsReady, customerName, phone, deliveryAddress]);
  useEffect(() => {
    async function loadLoyalty() {
      try {
        const response = await fetch("/api/orders/loyalty", { cache: "no-store" });
        if (response.ok) {
          setLoyalty(await response.json());
        }
      } catch (err) {
        console.error("Loyalty error:", err);
      }
    }

    void loadLoyalty();
  }, []);
  function saveCart(updatedCart: CartItem[]) {
    setCart(updatedCart);
    localStorage.setItem("zestique-cart", JSON.stringify(updatedCart));
  }

  function updateQuantity(menuItemId: number, change: number) {
    const updatedCart = cart
      .map((item) =>
        item.menuItemId === menuItemId
          ? { ...item, quantity: item.quantity + change }
          : item
      )
      .filter((item) => item.quantity > 0);

    saveCart(updatedCart);
  }

  function removeItem(menuItemId: number) {
    saveCart(
      cart.filter((item) => item.menuItemId !== menuItemId)
    );
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discountPercent = loyalty?.discountPercent ?? 0;
  const discountAmount = Math.round(total * discountPercent) / 100;
  const payable = total - discountAmount;
  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (cart.length === 0 || placingOrder) return;

    if (!customerName.trim() || !phone.trim() || !deliveryAddress.trim()) {
      setMessage("Please complete all delivery details.");
      return;
    }

    setPlacingOrder(true);
    setMessage("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName,
          phone,
          deliveryAddress,
          items: cart.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (response.status === 403) {
        setMessage(data.message || "Only customers can place orders.");
        return;
      }

      if (!response.ok) {
        setMessage(data.message || "Unable to place your order.");
        return;
      }

      localStorage.removeItem("zestique-cart");
      setCart([]);
      setOrderId(String(data.orderId));
      setOrderPlaced(true);
    } catch (error) {
      console.error("Checkout error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setPlacingOrder(false);
    }
  }

  if (loading || profileLoading) {
    return (
      <main className="min-h-screen bg-[#100d0b] flex items-center justify-center text-white">
        Loading your checkout...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#100d0b] px-5 py-12 text-white">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="text-sm tracking-widest text-[#c9a36a] hover:text-white"
        >
          ← BACK TO MENU
        </Link>

        <h1 className="mt-8 text-4xl font-serif text-[#e2c08c]">
          Your Checkout
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Complete your delivery details and confirm your order.
        </p>

        {cart.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#55432e] bg-[#1b1511] p-10 text-center">
            <h2 className="text-2xl font-serif text-[#e2c08c]">
              Your cart is empty
            </h2>

            <p className="mt-3 text-gray-400">
              Add some delicious dishes from our menu.
            </p>

            <Link
              href="/"
              className="mt-7 inline-block rounded-full bg-[#c9a36a] px-8 py-3 font-semibold text-[#17110c]"
            >
              EXPLORE MENU
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-2xl border border-[#55432e] bg-[#1b1511] p-6">
              <h2 className="mb-2 text-2xl font-serif text-[#e2c08c]">
                Delivery Information
              </h2>

              {autoFilled && (
                <p className="mb-5 text-xs text-green-400">
                  ✓ Your saved details were filled in automatically. You can edit them if needed.
                </p>
              )}

              <form onSubmit={placeOrder} className="mt-4 space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    required
                    minLength={2}
                    autoComplete="name"
                    placeholder="Enter your full name"
                    className="w-full rounded-lg border border-[#55432e] bg-[#100d0b] px-4 py-3 text-white outline-none focus:border-[#c9a36a]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    readOnly
                    className="w-full rounded-lg border border-[#55432e] bg-[#25201b] px-4 py-3 text-gray-400 outline-none"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Your registered account email.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    required
                    minLength={7}
                    maxLength={25}
                    autoComplete="tel"
                    placeholder="03XX XXXXXXX"
                    className="w-full rounded-lg border border-[#55432e] bg-[#100d0b] px-4 py-3 text-white outline-none focus:border-[#c9a36a]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Complete Delivery Address
                  </label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                    required
                    minLength={10}
                    rows={4}
                    autoComplete="street-address"
                    placeholder="House number, street, area, city..."
                    className="w-full resize-y rounded-lg border border-[#55432e] bg-[#100d0b] px-4 py-3 text-white outline-none focus:border-[#c9a36a]"
                  />
                </div>

                {message && (
                  <p className="rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={placingOrder}
                  className="w-full rounded-full bg-[#c9a36a] px-6 py-4 font-bold tracking-widest text-[#17110c] transition hover:bg-[#e0bd86] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {placingOrder ? "PLACING ORDER..." : "PLACE ORDER"}
                </button>

                <p className="text-center text-xs text-gray-500">
                  Your order will be saved with Pending status for restaurant confirmation.
                </p>
              </form>
            </section>

            <section className="h-fit rounded-2xl border border-[#55432e] bg-[#1b1511] p-6">
              <h2 className="mb-6 text-2xl font-serif text-[#e2c08c]">
                Your Order
              </h2>

              <div className="space-y-4">
                {cart.map((item) => (
                  <div
                    key={item.menuItemId}
                    className="flex items-center justify-between gap-4 border-b border-[#55432e] pb-4"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-white">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-sm text-gray-400">
                        Rs. {item.price.toLocaleString("en-PK")} each
                      </p>

                      <button
                        type="button"
                        onClick={() => removeItem(item.menuItemId)}
                        className="mt-2 text-xs tracking-wider text-red-400 hover:text-red-300"
                      >
                        REMOVE
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, -1)}
                        className="h-8 w-8 rounded-full border border-[#c9a36a] text-[#e2c08c]"
                      >
                        −
                      </button>

                      <span className="min-w-5 text-center">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, 1)}
                        className="h-8 w-8 rounded-full border border-[#c9a36a] text-[#e2c08c]"
                      >
                        +
                      </button>
                    </div>

                    <p className="min-w-20 text-right text-sm font-semibold text-white">
                      Rs.{" "}
                      {(item.price * item.quantity).toLocaleString("en-PK")}
                    </p>
                  </div>
                ))}
              </div>

                            {loyalty && (
                <div className="mt-6 rounded-lg border border-[#55432e] bg-[#100d0b] p-3 text-xs text-gray-300">
                  <p>
                    Your level: <span className="font-bold text-[#e2c08c]">{loyalty.level}</span>
                  </p>
                  <p className="mt-1 text-gray-500">{loyalty.nextText}</p>
                </div>
              )}

              {discountPercent > 0 && (
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-gray-300">
                    <span>Subtotal</span>
                    <span>Rs. {total.toLocaleString("en-PK")}</span>
                  </div>
                  <div className="flex items-center justify-between text-green-400">
                    <span>{loyalty?.level} discount ({discountPercent}%)</span>
                    <span>− Rs. {discountAmount.toLocaleString("en-PK")}</span>
                  </div>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between">
                <span className="text-gray-300">Total Amount</span>

                <span className="text-2xl font-bold text-[#e2c08c]">
                  Rs. {payable.toLocaleString("en-PK")}
                </span>
              </div>

              <p className="mt-4 text-xs text-gray-500">
                Final total is verified using current menu prices when your order is saved.
              </p>
            </section>
          </div>
        )}
      </div>

      {orderPlaced && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5">
          <div className="w-full max-w-md rounded-2xl border border-[#c9a36a] bg-[#1b1511] p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#c9a36a] text-3xl text-[#e2c08c]">
              ✓
            </div>

            <h2 className="mt-5 text-3xl font-serif text-[#e2c08c]">
              Thank You!
            </h2>

            <p className="mt-3 text-lg text-white">
              Your order has been placed successfully.
            </p>

            <p className="mt-3 text-sm text-gray-400">
              Your order has been sent to the restaurant. Our team will review it shortly.
            </p>

            <p className="mt-4 text-sm text-[#e2c08c]">
              Order ID: #{orderId}
            </p>

            <div className="mt-5 inline-block rounded-full border border-yellow-700/60 px-5 py-2 text-sm text-yellow-300">
              Status: Pending
            </div>

            <button
              onClick={() => router.push("/")}
              className="mt-7 w-full rounded-full bg-[#c9a36a] px-6 py-3 font-bold tracking-widest text-[#17110c] hover:bg-[#e0bd86]"
            >
                          <button
              onClick={() => router.push("/my-orders")}
              className="mt-3 w-full rounded-full border border-[#c9a36a] px-6 py-3 font-bold tracking-widest text-[#e2c08c] hover:bg-[#c9a36a] hover:text-[#17110c]"
            >
              TRACK MY ORDER
            </button>
              CONTINUE SHOPPING
            </button>
          </div>
        </div>
      )}
    </main>
  );
}