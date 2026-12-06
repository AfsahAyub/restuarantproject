
"use client";

import { useState } from "react";

type Dish = {
  id: number;
  name: string;
  price: number | string;
};

type CartItem = {
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
};

export default function AddToCartButton({ dish }: { dish: Dish }) {
  const [adding, setAdding] = useState(false);

  async function addToCart() {
    if (adding) return;

    setAdding(true);

    try {
      const sessionResponse = await fetch("/api/auth/get-session", {
        cache: "no-store",
      });

      const sessionData = await sessionResponse.json();

      if (!sessionData?.user || sessionData.user.role !== "customer") {
        window.location.href = "/login";
        return;
      }

      const savedCart = localStorage.getItem("zestique-cart");
      const cart: CartItem[] = savedCart ? JSON.parse(savedCart) : [];

      const existingItem = cart.find(
        (item) => item.menuItemId === dish.id
      );

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          menuItemId: dish.id,
          name: dish.name,
          price: Number(dish.price),
          quantity: 1,
        });
      }

      localStorage.setItem("zestique-cart", JSON.stringify(cart));

      alert(`${dish.name} added to your cart!`);
    } catch (error) {
      console.error("Cart error:", error);
      alert("Unable to add this dish. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={adding}
      className="mt-3 inline-flex w-auto min-w-[145px] items-center justify-center rounded-full bg-[#c9a36a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#17110c] transition hover:bg-[#e0bd86] disabled:opacity-50"
    >
      {adding ? "ADDING..." : "ADD TO CART +"}
    </button>
  );
}
