"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

type Dish = {
  id: number;
  name: string;
  description: string;
  detail: string;
  price: number | string;
  category: string | null;
  image_url?: string | null;
};

type Customer = {
  id: string;
  name: string;
  email: string;
  role?: string;
};

type CartItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

const emptyForm = {
  name: "",
  category: "",
  description: "",
  detail: "",
  price: "",
};

const foodImages = [
  "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=700&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1547592180-85f173990554?w=700&auto=format&fit=crop&q=85",
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=700&auto=format&fit=crop&q=85",
];

export default function Home() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isWaiter, setIsWaiter] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [popup, setPopup] = useState<{ type: "added" | "login"; name: string } | null>(null);
    const [sugCategory, setSugCategory] = useState("Menu");
  const [sugMessage, setSugMessage] = useState("");
  const [sugSending, setSugSending] = useState(false);
  const [sugResult, setSugResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [imageInputKey, setImageInputKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  function resetDishImage() {
    setImageFile(null);
    setImageUrl("");
    setImagePreview("");
    setImageInputKey((current) => current + 1);
  }

  async function uploadDishImage(): Promise<string | null> {
    if (!imageFile) {
      return imageUrl || null;
    }

    if (!imageFile.type.startsWith("image/")) {
      throw new Error("Please select a valid image file.");
    }

    if (imageFile.size > 10 * 1024 * 1024) {
      throw new Error("Image size must be less than 10 MB.");
    }

    const uploadData = new FormData();
    uploadData.append("file", imageFile);
    uploadData.append("upload_preset", "zestique_dishes");
    uploadData.append("folder", "zestique-dishes");

    const response = await fetch(
      "https://api.cloudinary.com/v1_1/adm2jevz/image/upload",
      {
        method: "POST",
        body: uploadData,
      }
    );

    const data = await response.json();

    if (!response.ok || !data.secure_url) {
      throw new Error(
        data.error?.message || "Image upload failed. Please try again."
      );
    }

    return data.secure_url;
  }

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("zestique-cart");

      if (savedCart) {
        const parsed = JSON.parse(savedCart);

        if (Array.isArray(parsed)) {
          setCart(
            parsed
              .map((item) => ({
                id: Number(item.menuItemId ?? item.id),
                name: String(item.name ?? ""),
                price: Number(item.price),
                quantity: Number(item.quantity),
              }))
              .filter(
                (item) =>
                  Number.isSafeInteger(item.id) &&
                  item.id > 0 &&
                  item.name &&
                  Number.isFinite(item.price) &&
                  item.price >= 0 &&
                  Number.isInteger(item.quantity) &&
                  item.quantity > 0
              )
          );
        }
      }
    } catch (error) {
      console.error("Could not restore cart:", error);
      localStorage.removeItem("zestique-cart");
    }
  }, []);

  useEffect(() => {
    async function initializePage() {
      try {
        const [adminResponse, customerResponse] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/auth/get-session", { cache: "no-store" }),
        ]);

        const adminData = await adminResponse.json();
        const customerData = await customerResponse.json();

        const adminLoggedIn =
          adminResponse.ok && adminData.isAdmin === true;

        const loggedInUser = customerData?.user ?? null;
        const waiterLoggedIn =
          !adminLoggedIn && loggedInUser?.role === "waiter";

        setIsAdmin(adminLoggedIn);
        setIsWaiter(waiterLoggedIn);
        setCustomer(
          !adminLoggedIn && !waiterLoggedIn ? loggedInUser : null
        );
      } catch (error) {
        console.error("Authentication check failed:", error);
        setIsAdmin(false);
        setIsWaiter(false);
        setCustomer(null);
      } finally {
        setCheckingAuth(false);
      }

      await loadDishes();
    }

    initializePage();
  }, []);
  useEffect(() => {
    if (checkingAuth || !customer) return;

    try {
      const raw = localStorage.getItem("zestique-pending");
      if (!raw) return;
      localStorage.removeItem("zestique-pending");

      const dish = JSON.parse(raw);
      if (
        !Number.isSafeInteger(dish.id) ||
        !dish.name ||
        !Number.isFinite(dish.price)
      ) {
        return;
      }

      const existing = cart.find((item) => item.id === dish.id);
      const updated = existing
        ? cart.map((item) =>
            item.id === dish.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [
            ...cart,
            { id: dish.id, name: String(dish.name), price: Number(dish.price), quantity: 1 },
          ];

      saveCart(updated);
      setPopup({ type: "added", name: String(dish.name) });
      document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      console.error("Pending dish error:", err);
    }
  }, [checkingAuth, customer]);
    async function submitSuggestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSugResult(null);

    if (sugMessage.trim().length < 10) {
      setSugResult({ ok: false, text: "Please write at least 10 characters." });
      return;
    }

    try {
      setSugSending(true);
      const response = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: sugCategory,
          message: sugMessage,
          name: customer?.name || "",
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send your suggestion.");
      }

      setSugMessage("");
      setSugResult({ ok: true, text: data.message });
    } catch (err) {
      setSugResult({
        ok: false,
        text: err instanceof Error ? err.message : "Unable to send your suggestion.",
      });
    } finally {
      setSugSending(false);
    }
  }
  async function loadDishes() {
    setLoadingMenu(true);

    try {
      const response = await fetch("/api/menu", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Menu could not be loaded.");
      }

      const data = await response.json();
      setDishes(data);
    } catch (error) {
      console.error("Menu loading error:", error);
      setError(
        error instanceof Error ? error.message : "Menu loading failed."
      );
    } finally {
      setLoadingMenu(false);
    }
  }

  function updateForm(field: keyof typeof emptyForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function validateForm() {
    if (
      !form.name.trim() ||
      !form.category.trim() ||
      !form.description.trim() ||
      !form.detail.trim() ||
      form.price.trim() === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      setError("Please fill in all fields with valid information.");
      return false;
    }

    return true;
  }

  function selectDishImage(file: File | undefined) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10 MB.");
      return;
    }

    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function addDish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const uploadedImageUrl = await uploadDishImage();

      const response = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          image_url: uploadedImageUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Dish could not be added.");
      }

      setForm(emptyForm);
      resetDishImage();
      setShowAddForm(false);
      setMessage("New dish added successfully!");
      await loadDishes();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to add dish."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(dish: Dish) {
    setEditingId(dish.id);
    setShowAddForm(false);
    setError("");
    setMessage("");

    setForm({
      name: dish.name,
      category: dish.category || "",
      description: dish.description,
      detail: dish.detail,
      price: String(dish.price),
    });

    setImageFile(null);
    setImageUrl(dish.image_url || "");
    setImagePreview(dish.image_url || "");
    setImageInputKey((current) => current + 1);

    document.getElementById("menu")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  async function saveDish(
    event: FormEvent<HTMLFormElement>,
    id: number
  ) {
    event.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const uploadedImageUrl = await uploadDishImage();

      const response = await fetch(`/api/menu/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          image_url: uploadedImageUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Dish could not be updated.");
      }

      setEditingId(null);
      setForm(emptyForm);
      resetDishImage();
      setMessage("Dish updated successfully!");
      await loadDishes();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to update dish."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteDish(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this dish?"
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/menu/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Dish could not be deleted.");
      }

      setDishes((current) => current.filter((dish) => dish.id !== id));
      const updatedCart = cart.filter((item) => item.id !== id);
      saveCart(updatedCart);
      setMessage("Dish deleted successfully!");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to delete dish."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function saveCart(updatedCart: CartItem[]) {
    setCart(updatedCart);
    localStorage.setItem(
      "zestique-cart",
      JSON.stringify(
        updatedCart.map((item) => ({
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        }))
      )
    );
  }

  function addToCart(dish: Dish) {
      if (!customer) {
      localStorage.setItem(
        "zestique-pending",
        JSON.stringify({ id: dish.id, name: dish.name, price: Number(dish.price) })
      );
      setPopup({ type: "login", name: dish.name });
      return;
    }

    const existing = cart.find((item) => item.id === dish.id);

    const updatedCart = existing
      ? cart.map((item) =>
          item.id === dish.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      : [
          ...cart,
          {
            id: dish.id,
            name: dish.name,
            price: Number(dish.price),
            quantity: 1,
          },
        ];

    saveCart(updatedCart);
        setPopup({ type: "added", name: dish.name });
    setError("");
  }

  function updateQuantity(id: number, change: number) {
    const updatedCart = cart
      .map((item) =>
        item.id === id
          ? { ...item, quantity: item.quantity + change }
          : item
      )
      .filter((item) => item.quantity > 0);

    saveCart(updatedCart);
  }

  function removeFromCart(id: number) {
    saveCart(cart.filter((item) => item.id !== id));
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  function checkout() {
    window.location.href = "/cart";
  }

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    try {
      const result = await authClient.signOut();

      if (result.error) {
        throw new Error(result.error.message || "Logout failed.");
      }

      setIsAdmin(false);
      setIsWaiter(false);
      setCustomer(null);

      if (customer) {
        setCart([]);
        localStorage.removeItem("zestique-cart");
      }

      setShowAccountMenu(false);
      setShowPasswordForm(false);
      setShowAddForm(false);
      setEditingId(null);
      setForm(emptyForm);
      resetDishImage();

      window.location.href = "/";
    } catch (error) {
      console.error("Logout failed:", error);
      setError("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    setChangingPassword(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password could not be changed.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
      setShowAccountMenu(false);

      setMessage(
        "Password changed successfully! Please use your new password next time you login."
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to change password."
      );
    } finally {
      setChangingPassword(false);
    }
  }

  function renderFields() {
    return (
      <>
        <div>
          <label className="admin-label">Dish Name *</label>
          <input
            required
            value={form.name}
            onChange={(e) => updateForm("name", e.target.value)}
            placeholder="e.g. Italian Pasta, Sushi, Biryani"
            className="admin-input"
          />
        </div>

        <div>
          <label className="admin-label">Cuisine / Category *</label>
          <input
            required
            value={form.category}
            onChange={(e) => updateForm("category", e.target.value)}
            placeholder="e.g. Pakistani, Italian, Chinese"
            className="admin-input"
          />
        </div>

        <div>
          <label className="admin-label">Description *</label>
          <textarea
            required
            rows={3}
            value={form.description}
            onChange={(e) => updateForm("description", e.target.value)}
            placeholder="Write a description of your dish..."
            className="admin-input"
          />
        </div>

        <div>
          <label className="admin-label">Dish Detail *</label>
          <input
            required
            value={form.detail}
            onChange={(e) => updateForm("detail", e.target.value)}
            placeholder="e.g. Large Portion, Chef's Special"
            className="admin-input"
          />
        </div>

        <div>
          <label className="admin-label">Price (Rs.) *</label>
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => updateForm("price", e.target.value)}
            placeholder="Enter dish price"
            className="admin-input"
          />
        </div>

        <div>
          <label className="admin-label">Dish Image</label>

          <input
            key={imageInputKey}
            type="file"
            accept="image/*"
            className="admin-input"
            onChange={(e) => selectDishImage(e.target.files?.[0])}
          />

          <p className="text-xs text-[#a99a85] mt-2">
            Select an image from your computer. Maximum size: 10 MB.
          </p>

          {imagePreview && (
            <div className="mt-4">
              <img
                src={imagePreview}
                alt="Dish preview"
                className="w-full max-w-xs h-48 object-cover border border-[#c6a36b]/50"
              />
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <style>{`
        * { box-sizing: border-box; scroll-behavior: smooth; }
        html { scroll-behavior: smooth; }
        body { margin: 0; background: #17191b; color: #f0f0ed; font-family: Arial, Helvetica, sans-serif; }
        a { color: inherit; text-decoration: none; }
        button { cursor: pointer; font-family: inherit; }
        .site-header { min-height: 76px; padding: 0 6%; display: flex; align-items: center; justify-content: space-between; background: #17191b; border-bottom: 1px solid rgba(220,203,169,.13); position: sticky; top: 0; z-index: 20; }
        .brand { font-family: Georgia,serif; font-size: 34px; letter-spacing: -1px; color: #d5c19a; }
        .brand span { color: #f4f1e9; }
        .nav-links { display: flex; align-items: center; gap: 25px; }
        .nav-links a { color: #c7c8c8; font-size: 10px; letter-spacing: 1.5px; transition: .3s; }
        .nav-links a:hover { color: #d5c19a; }
        .admin-nav-link,.account-button { border: 1px solid #8f8064; padding: 12px 15px; color: #d5c19a !important; background: transparent; font-size: 10px; letter-spacing: 1.5px; white-space: nowrap; }
        .admin-nav-link:hover,.account-button:hover,.account-button.active { background: #d5c19a; color: #17191b !important; }
        .account-wrap { position: relative; }
        .account-dropdown { position: absolute; top: calc(100% + 14px); right: 0; width: min(350px,calc(100vw - 30px)); max-height: 75vh; overflow-y: auto; padding: 22px; background: #24272a; border: 1px solid #8f8064; box-shadow: 0 15px 45px rgba(0,0,0,.55); z-index: 50; text-align: left; }
        .account-heading { color: #e0cfad; font-family: Georgia,serif; font-size: 21px; margin-bottom: 5px; }
        .account-subtitle { color: #aeb0b0; font-size: 11px; margin-bottom: 18px; }
        .account-option { display: block; width: 100%; text-align: left; padding: 12px 10px; color: #e0cfad; background: transparent; border: 1px solid transparent; font-size: 11px; letter-spacing: 1px; }
        .account-option:hover { background: #303438; border-color: #8f8064; }
        .account-logout { color: #e29a91; border-top: 1px solid #49443b; margin-top: 8px; padding-top: 16px; }
        .account-password-panel { border-top: 1px solid #625943; margin-top: 12px; padding-top: 18px; }
        .account-password-panel h4 { color: #e0cfad; font-family: Georgia,serif; font-size: 19px; margin-bottom: 16px; }
        .hero { min-height: 690px; padding: 75px 7%; display: grid; grid-template-columns: .9fr 1.1fr; align-items: center; gap: 45px; background: radial-gradient(ellipse at 15% 50%,#303438 0%,#17191b 58%); overflow: hidden; }
        .hero-content { max-width: 570px; padding: 35px 0; position: relative; z-index: 2; }
        .eyebrow { color: #c8b58f; font-size: 10px; font-weight: bold; letter-spacing: 4px; text-transform: uppercase; }
        .hero h1 { font-family: Georgia,serif; font-size: clamp(57px,6.4vw,91px); font-weight: normal; line-height: .99; letter-spacing: -3px; margin: 29px 0; color: #f4f2ed; }
        .hero h1 em { color: #d5c19a; font-weight: normal; }
        .hero-description { max-width: 410px; color: #b9bcbd; font-size: 14px; line-height: 2; }
        .hero-buttons { display: flex; align-items: center; gap: 27px; flex-wrap: wrap; margin-top: 35px; }
        .gold-button { display: inline-block; padding: 17px 25px; background: #cbbb9b; color: #202326; font-size: 10px; font-weight: bold; letter-spacing: 2px; transition: .3s; border: 0; }
        .gold-button:hover { background: #e2d5bb; transform: translateY(-3px); }
        .discover-link { color: #d7d5ce; font-size: 10px; letter-spacing: 1.5px; border-bottom: 1px solid #a99a7a; padding-bottom: 7px; }
        .hero-visual { position: relative; min-height: 530px; display: flex; align-items: center; justify-content: center; }
        .hero-image-frame { width: 100%; height: 520px; position: relative; overflow: hidden; border-radius: 48% 48% 3px 3px; border: 1px solid rgba(213,193,154,.4); box-shadow: 0 25px 80px rgba(0,0,0,.45); }
        .hero-image-frame img { width: 100%; height: 100%; object-fit: cover; display: block; filter: brightness(.82); transition: transform 1s; }
        .hero-image-frame:hover img { transform: scale(1.04); }
        .hero-image-caption { position: absolute; bottom: 28px; left: 28px; color: #fff; font-family: Georgia,serif; font-size: 23px; text-shadow: 0 2px 15px #000; }
        .hero-side-note { position: absolute; right: -17px; top: 50%; writing-mode: vertical-rl; color: #c8b58f; letter-spacing: 4px; font-size: 9px; }
        .hero-bottom-note { grid-column: 1 / -1; margin-top: -5px; color: #9b9c99; font-size: 9px; letter-spacing: 3px; }
        .intro-strip { display: grid; grid-template-columns: repeat(3,1fr); border-top: 1px solid #3b3e40; border-bottom: 1px solid #3b3e40; background: #222528; padding: 27px 8%; }
        .intro-item { text-align: center; padding: 8px 15px; border-right: 1px solid #414548; }
        .intro-item:last-child { border: none; }
        .intro-item strong { display: block; color: #d5c19a; font-family: Georgia,serif; font-size: 21px; font-weight: normal; margin-bottom: 7px; }
        .intro-item span { color: #aeb0b0; font-size: 9px; letter-spacing: 2px; }
        .section { padding: 110px 9%; }
        .about-section { background: #292d30; color: #f0f0ed; }
        .about-grid { max-width: 1200px; margin: auto; display: grid; grid-template-columns: 1.05fr .95fr; align-items: center; gap: 85px; }
        .about-visual { position: relative; padding: 0 25px 25px 0; }
        .about-visual::after { content: ""; position: absolute; right: 0; bottom: 0; width: 75%; height: 75%; border: 1px solid #b7a783; z-index: 0; }
        .about-image { width: 100%; height: 490px; object-fit: cover; position: relative; z-index: 1; display: block; }
        .about-copy { position: relative; z-index: 1; }
        .about-copy .eyebrow,.section-heading .eyebrow { color: #c8b58f; }
        .about-heading { font-family: Georgia,serif; font-size: clamp(44px,5vw,67px); line-height: 1.08; letter-spacing: -2px; font-weight: normal; margin: 22px 0; color:#f2f0e9; }
        .about-heading em,.section-heading h2 em { color: #d5c19a; font-weight: normal; }
        .about-text { color: #b9bcbd; font-size: 13px; line-height: 2.1; margin-bottom: 17px; }
        .text-link { display: inline-block; margin-top: 18px; color: #d5c19a; font-size: 10px; font-weight: bold; letter-spacing: 2px; border-bottom: 1px solid #a99a7a; padding-bottom: 9px; }
        .story-section { padding: 95px 9%; background: #17191b; text-align: center; }
        .story-section h2 { max-width: 850px; margin: 22px auto 15px; color: #f2f0e9; font-family: Georgia,serif; font-size: clamp(30px,4.5vw,49px); line-height: 1.45; font-weight: normal; }
        .story-section h2 em { color: #d5c19a; }
        .story-section p { color: #b9bcbd; font-size: 12px; line-height: 2; }
        .gallery-section { background: #292d30; color: #f0f0ed; padding: 100px 8%; }
        .section-heading { text-align: center; margin-bottom: 48px; }
        .section-heading h2 { font-family: Georgia,serif; font-weight: normal; font-size: clamp(40px,5vw,57px); margin: 17px 0; color:#f2f0e9; }
        .section-heading p { color: #b9bcbd; font-size: 13px; line-height: 1.8; }
        .gallery-grid { max-width: 1200px; margin: auto; display: grid; grid-template-columns: 1.15fr 1fr 1fr; gap: 18px; }
        .gallery-card { position: relative; height: 320px; overflow: hidden; }
        .gallery-card img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .7s; }
        .gallery-card:hover img { transform: scale(1.07); }
        .gallery-card::after { content: ""; position: absolute; inset: 35% 0 0; background: linear-gradient(transparent,rgba(0,0,0,.75)); }
        .gallery-caption { position: absolute; z-index: 1; bottom: 22px; left: 22px; color: white; font-family: Georgia,serif; font-size: 22px; }
        .menu-section { background: radial-gradient(ellipse at 50% 0%,#303438,#17191b 65%); color: #eee; }
        .menu-section .section-heading .eyebrow { color: #c8b58f; }
        .menu-section .section-heading h2 { color: #f2f0e9; }
        .menu-section .section-heading p { color: #b9bcbd; }
        .dish-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 24px; max-width: 1240px; margin: 0 auto; align-items: stretch; }
        .dish-card { min-width: 0; display: flex; flex-direction: column; align-items: stretch; padding: 14px; background: #25292c; border: 1px solid rgba(213,193,154,.2); transition: border-color .25s,transform .25s,background .25s; }
        .dish-card:hover { border-color: rgba(213,193,154,.7); background: #2d3235; transform: translateY(-4px); }
        .dish-image { display: block; width: 100%; height: 225px; flex: 0 0 auto; object-fit: cover; background: #303438; }
        .dish-info { min-width: 0; display: flex; flex: 1; flex-direction: column; align-items: flex-start; padding: 19px 7px 8px; overflow-wrap: anywhere; }
        .dish-label { color: #d5c19a; font-size: 9px; letter-spacing: 2px; text-transform: uppercase; }
        .dish-info h3 { color: #f3f1eb; font-family: Georgia,serif; font-size: 25px; font-weight: normal; line-height: 1.2; overflow-wrap: anywhere; margin: 10px 0; }
        .dish-info p { color: #b9bcbd; font-size: 12px; line-height: 1.85; margin: 0 0 10px; }
        .dish-detail { color: #c8b58f; font-size: 10px; letter-spacing: .5px; margin-top: auto; padding-top: 4px; }
        .dish-price { color: #e0d0ad; font-family: Georgia,serif; font-size: 22px; white-space: nowrap; padding: 0 7px 17px; margin-top: 2px; }
        .add-cart-button { width: 100%; margin-top: 17px; padding: 13px 15px; border: 1px solid #cbbb9b; background: #cbbb9b; color: #202326; font-size: 10px; font-weight: 700; letter-spacing: 1.7px; transition: .2s; }
        .add-cart-button:hover { background: #e2d5bb; border-color: #e2d5bb; }
        .admin-controls { max-width: 1240px; margin: 0 auto 34px; padding: 28px; border: 1px solid rgba(213,193,154,.35); background: rgba(255,255,255,.035); }
        .admin-primary,.admin-action,.admin-danger { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; padding: 11px 16px; border: 1px solid #9b8c6e; background: transparent; color: #e0d0ad; font-size: 10px; font-weight: 700; letter-spacing: 1.2px; transition: .2s; cursor: pointer; text-align: center; }
        .admin-primary { background: #cbbb9b; color: #202326; border-color: #cbbb9b; }
        .admin-primary:hover { background: #e2d5bb; border-color: #e2d5bb; }
        .admin-action:hover { background: #cbbb9b; color: #202326; }
        .admin-danger { border-color: #89524a; color: #e29a91; }
        .admin-danger:hover { background: #7b3932; color: #fff; }
        .admin-label { display: block; color: #e0d0ad; font-size: 11px; margin-bottom: 8px; }
        .admin-input { display: block; width: 100%; padding: 12px 13px; color: #f2f0e9; background: #1c1f21; border: 1px solid #55534c; outline: none; font: inherit; font-size: 13px; }
        .admin-input:focus { border-color: #cbbb9b; }
        .cart-button { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 10px 15px; border: 1px solid #9b8c6e; background: transparent; color: #e0d0ad; font-size: 10px; letter-spacing: 1.5px; white-space: nowrap; }
        .cart-button:hover { background: #cbbb9b; color: #202326; }
        .cart-link { text-decoration: none; }
        .cart-panel { max-width: 1240px; margin: 0 auto 35px; padding: 25px; background: #25292c; border: 1px solid rgba(213,193,154,.4); }
        .cart-panel h3 { margin: 0 0 18px; color: #e0d0ad; font-family: Georgia,serif; font-size: 26px; }
        .cart-row { display: grid; grid-template-columns: minmax(0,1fr) auto auto; gap: 20px; align-items: center; padding: 15px 0; border-bottom: 1px solid rgba(213,193,154,.2); color: #eee; }
        .quantity-controls { display: flex; align-items: center; gap: 10px; }
        .quantity-controls button { min-width: 32px; min-height: 32px; padding: 5px 9px; border: 1px solid #8f8064; background: transparent; color: #e0d0ad; }
        .quantity-controls span { min-width: 18px; text-align: center; }
        .cart-total { padding: 20px 0; color: #e0d0ad; text-align: right; font-family: Georgia,serif; font-size: 23px; }
        .cart-checkout-link { margin-top: 5px; }
        .empty-menu { max-width: 1240px; margin: 0 auto; padding: 45px 20px; border: 1px dashed #77705e; color: #c0b9a9; text-align: center; }
        .memory-section { min-height: 500px; padding: 100px 8%; display: flex; align-items: center; justify-content: center; text-align: center; background: linear-gradient(rgba(23,25,27,.76),rgba(23,25,27,.86)),url("https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1800&auto=format&fit=crop&q=85") center/cover no-repeat; }
        .memory-content { width: 100%; max-width: 700px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
        .memory-content h2 { margin: 22px 0; color: #f4f2ed; font-family: Georgia,serif; font-size: clamp(48px,6vw,76px); font-weight: normal; line-height: 1.05; }
        .memory-content h2 em { color: #d5c19a; font-weight: normal; }
        .memory-content p { max-width: 540px; margin: 0 auto 28px; color: #dedbd2; font-size: 13px; line-height: 2; }
        .site-footer { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 15px; padding: 55px 7% 28px; background: #111315; text-align: center; border-top: 1px solid rgba(213,193,154,.2); }
        .footer-brand { color: #d5c19a; font-family: Georgia,serif; font-size: 39px; letter-spacing: -1px; }
        .footer-tagline { color: #aeb0b0; font-size: 9px; letter-spacing: 3px; }
        .footer-links { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 28px; margin: 17px auto; }
        .footer-links a { color: #c7c8c8; font-size: 11px; transition: color .2s; }
        .footer-links a:hover { color: #d5c19a; }
        .copyright { width: 100%; padding-top: 20px; border-top: 1px solid rgba(213,193,154,.12); color: #92938f; font-size: 10px; text-align: center; }
                html { scroll-padding-top: 80px; }
        .nav-user { color: #d5c19a; font-size: 10px; letter-spacing: 1.5px; white-space: nowrap; }
        .nav-register { background: #cbbb9b; color: #17191b !important; border-color: #cbbb9b; }
        .nav-register:hover { background: #e2d5bb; }
                .suggest-section { padding: 90px 9%; background: #292d30; }
        .suggest-box { max-width: 640px; margin: 0 auto; }
        .suggest-form { display: grid; gap: 18px; }
        .suggest-ok { color: #8fd19e; font-size: 13px; margin: 0; }
        .suggest-bad { color: #e29a91; font-size: 13px; margin: 0; }
                .nav-staff { margin-left: 6px; border-style: dashed; border-color: #6d7479; color: #aeb0b0 !important; }
        .nav-staff:hover { background: #aeb0b0; color: #17191b !important; }
        .nav-links { flex-wrap: wrap; justify-content: flex-end; }
        .popup-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.6); display: grid; place-items: center; z-index: 200; padding: 16px; }
        .popup-card { width: 100%; max-width: 380px; background: #24272a; border: 1px solid #8f8064; padding: 28px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,.6); }
        .popup-icon { width: 54px; height: 54px; margin: 0 auto; display: grid; place-items: center; border: 2px solid #d5c19a; border-radius: 50%; color: #d5c19a; font-size: 24px; }
        .popup-card h3 { font-family: Georgia,serif; color: #e0cfad; font-size: 22px; font-weight: normal; margin: 14px 0 8px; }
        .popup-card p { color: #b9bcbd; font-size: 13px; line-height: 1.7; margin: 0 0 20px; }
        .popup-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .popup-actions > * { flex: 1; min-width: 120px; text-align: center; }
        @media(max-width:850px) { .nav-links { gap:14px; } .nav-links a { font-size:9px; } }
        @media(max-width:650px) {
          .site-header { min-height:70px; padding:17px 5%; justify-content:flex-end; }
          .nav-links { gap:10px; flex-wrap:wrap; justify-content:flex-end; }
          .nav-links a { font-size:9px; letter-spacing:1px; }
          .hero { grid-template-columns:1fr; padding:65px 7% 45px; gap:20px; }
          .hero-content { padding:25px 0 10px; }
          .hero h1 { font-size:59px; }
          .hero-visual { min-height:370px; }
          .hero-image-frame { height:370px; width:90%; }
          .hero-side-note { right:-1px; }
          .hero-bottom-note { font-size:8px; }
          .intro-strip { grid-template-columns:1fr; padding:15px 8%; }
          .intro-item { border-right:none; border-bottom:1px solid #414548; padding:17px; }
          .intro-item:last-child { border-bottom:none; }
          .section { padding:75px 7%; }
          .about-grid { grid-template-columns:1fr; gap:40px; }
          .about-image { height:350px; }
          .story-section { padding:75px 8%; }
          .gallery-section { padding:75px 7%; }
          .gallery-grid { grid-template-columns:1fr 1fr; }
          .gallery-card { height:220px; }
          .gallery-card:first-child { grid-column:1 / -1; }
          .dish-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:15px; }
          .dish-card { padding:10px; }
          .dish-image { height:180px; }
          .dish-info { padding:15px 5px 7px; }
          .dish-info h3 { font-size:20px; }
          .dish-price { font-size:18px; padding:0 5px 13px; }
          .cart-row { grid-template-columns:1fr; gap:12px; }
          .cart-total { text-align:left; }
          .site-footer { padding-left:6%; padding-right:6%; }
          .memory-section { min-height:420px; }
          .footer-links { gap:18px; }
          .admin-controls { padding:17px; }
        }
        @media(max-width:380px) { .nav-links { gap:8px; } .hero h1 { font-size:51px; } .dish-grid { grid-template-columns:1fr; } .dish-image { height:220px; } .dish-info h3 { font-size:22px; } }
      `}</style>

      <header className="site-header">
        <a href="#home" className="brand">Zestique<span>.</span></a>
        <nav className="nav-links">
          <a href="#home">HOME</a>
          <a href="#about">OUR STORY</a>
          <a href="#gallery">EXPERIENCE</a>
          <a href="#menu">MENU</a>
                              <a href={isAdmin ? "/admin#suggestions" : "#suggestions"}>SUGGESTIONS</a>
                   {!checkingAuth && !isAdmin && !isWaiter && (
            <button
              type="button"
              className="cart-button"
              onClick={() => {
                if (customer) {
                  setShowCart((current) => !current);
                  document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
                } else {
                  setPopup({ type: "login", name: "" });
                }
              }}
            >
              BAG ({cartCount})
            </button>
          )}
                  {!checkingAuth && customer && (
            <>
              <a className="admin-nav-link" href="/my-orders">MY ORDERS</a>
              <span className="nav-user">HI, {(customer.name || "").split(" ")[0].toUpperCase()}</span>
              <button type="button" className="admin-nav-link" onClick={handleLogout} disabled={loggingOut}>
                {loggingOut ? "..." : "LOGOUT"}
              </button>
            </>
          )}
          {!checkingAuth && isWaiter && <a className="admin-nav-link" href="/waiter">WAITER PANEL</a>}
          {!checkingAuth && isAdmin && <a className="admin-nav-link" href="/admin">ADMIN DASHBOARD</a>}
                              {!checkingAuth && !customer && !isAdmin && !isWaiter && (
            <>
              <a className="admin-nav-link" href="/login">CUSTOMER LOGIN</a>
              <a className="admin-nav-link nav-register" href="/register">REGISTER</a>
              <a className="admin-nav-link nav-staff" href="/login?type=staff">♙ STAFF LOGIN</a>
            </>
          )}
        </nav>
      </header>


      {isAdmin && showAccountMenu && showPasswordForm && (
        <div className="account-dropdown" style={{ position: "fixed", top: 24, right: 24, zIndex: 90 }}>
          <div className="account-heading">Admin Settings</div>
          <p className="account-subtitle">Change your administrator password.</p>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div><label className="admin-label">Current Password *</label><input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="admin-input" placeholder="Enter current password" /></div>
            <div><label className="admin-label">New Password *</label><input type="password" required minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="admin-input" placeholder="Minimum 8 characters" /></div>
            <div><label className="admin-label">Confirm New Password *</label><input type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="admin-input" placeholder="Confirm new password" /></div>
            <button type="submit" disabled={changingPassword} className="admin-primary w-full disabled:opacity-50">{changingPassword ? "CHANGING PASSWORD..." : "UPDATE PASSWORD"}</button>
          </form>
          <button type="button" className="account-option account-logout" onClick={() => { setShowAccountMenu(false); setShowPasswordForm(false); }}>CLOSE</button>
        </div>
      )}
      {popup && (
        <div className="popup-overlay" onClick={() => setPopup(null)}>
          <div className="popup-card" onClick={(e) => e.stopPropagation()}>
            {popup.type === "added" ? (
              <>
                <div className="popup-icon">✓</div>
                <h3>Added to your bag</h3>
                <p>{popup.name} has been added to your cart.</p>
                <div className="popup-actions">
                  <button type="button" className="admin-action" onClick={() => setPopup(null)}>
                    CONTINUE
                  </button>
                  <button type="button" className="admin-primary" onClick={() => { window.location.href = "/cart"; }}>
                    VIEW BAG
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="popup-icon">♙</div>
                <h3>Login to order</h3>
                <p>
                  {popup.name
                    ? `Please login or create an account. ${popup.name} will be added to your bag right after.`
                    : "Please login or create an account to start your order."}
                </p>
                <div className="popup-actions">
                  <a href="/login" className="admin-action">LOGIN</a>
                  <a href="/register" className="admin-primary">REGISTER</a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">A FINE DINING EXPERIENCE</span>
            <h1>Taste The<br /><em>Art Of</em><br />Dining.</h1>
            <p className="hero-description">
              Discover a world of beautiful flavors, carefully
              crafted dishes and unforgettable moments.
              Welcome to the art of dining at Zestique.
            </p>
            <div className="hero-buttons">
              <a href="#menu" className="gold-button">EXPLORE OUR MENU</a>
              <a href="#about" className="discover-link">DISCOVER OUR STORY →</a>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image-frame">
              <img
                src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&auto=format&fit=crop&q=90"
                alt="Elegant fine dining food presentation"
              />
              <div className="hero-image-caption">An experience beyond taste.</div>
            </div>
            <div className="hero-side-note">WHERE FLAVOR MEETS ELEGANCE</div>
          </div>

          <div className="hero-bottom-note">
            GOOD FOOD · BEAUTIFUL MOMENTS · TIMELESS MEMORIES
          </div>
        </section>

        <section className="intro-strip">
          <div className="intro-item">
            <strong>Thoughtfully Crafted</strong>
            <span>EVERY DETAIL MATTERS</span>
          </div>
          <div className="intro-item">
            <strong>Fresh Ingredients</strong>
            <span>QUALITY IN EVERY BITE</span>
          </div>
          <div className="intro-item">
            <strong>Beautiful Moments</strong>
            <span>MADE TO BE REMEMBERED</span>
          </div>
        </section>

        <section className="section about-section" id="about">
          <div className="about-grid">
            <div className="about-visual">
              <img
                className="about-image"
                src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1100&auto=format&fit=crop&q=90"
                alt="Beautifully prepared restaurant cuisine"
              />
            </div>
            <div className="about-copy">
              <span className="eyebrow">THE STORY OF ZESTIQUE</span>
              <h2 className="about-heading">
                Not Just Food.<br />An Art Of<br /><em>Living.</em>
              </h2>
              <p className="about-text">
                Welcome to Zestique, where passion meets creativity
                and every plate tells a story. We believe dining
                should be more than simply enjoying a meal — it
                should be an experience worth remembering.
              </p>
              <p className="about-text">
                From carefully selected ingredients to thoughtful
                presentation, every detail reflects our love for
                beautiful food and meaningful moments.
              </p>
              <a href="#menu" className="text-link">EXPLORE OUR CUISINE →</a>
            </div>
          </div>
        </section>

        <section className="story-section">
          <span className="eyebrow">THE ZESTIQUE PHILOSOPHY</span>
          <h2>“A great meal is not only tasted,<em> it is remembered.</em>”</h2>
          <p>A little elegance, a lot of flavor, and moments that stay with you.</p>
        </section>

        <section className="gallery-section" id="gallery">
          <div className="section-heading">
            <span className="eyebrow">A FEAST FOR THE SENSES</span>
            <h2>Made With <em>Passion.</em></h2>
            <p>Every creation is an invitation to discover something delicious.</p>
          </div>
          <div className="gallery-grid">
            <div className="gallery-card">
              <img src="https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=900&auto=format&fit=crop&q=85" alt="Freshly prepared pasta" />
              <div className="gallery-caption">The Art of Flavor</div>
            </div>
            <div className="gallery-card">
              <img src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=85" alt="Fresh gourmet salad" />
              <div className="gallery-caption">Fresh & Beautiful</div>
            </div>
            <div className="gallery-card">
              <img src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&auto=format&fit=crop&q=85" alt="Gourmet pizza" />
              <div className="gallery-caption">Made to Delight</div>
            </div>
          </div>
        </section>

        <section className="section menu-section" id="menu">
          <div className="section-heading">
            <span className="eyebrow">A TASTE OF EXCELLENCE</span>
            <h2>Our Signature <em>Menu.</em></h2>
            <p>Explore our selection of delicious creations, prepared to make every visit special.</p>
          </div>

          {message && (
            <div className="max-w-5xl mx-auto mb-5 border border-green-800 bg-green-950/30 p-4 text-green-300 text-sm">
              {message}
            </div>
          )}

          {error && (
            <div className="max-w-5xl mx-auto mb-5 border border-red-800 bg-red-950/40 p-4 text-red-300 text-sm">
              {error}
            </div>
          )}

          {customer && showCart && (
            <div className="cart-panel">
              <h3>Your Shopping Cart</h3>

              {cart.length === 0 ? (
                <p className="text-[#b9a58b]">Your cart is empty. Add some delicious dishes!</p>
              ) : (
                <>
                  {cart.map((item) => (
                    <div className="cart-row" key={item.id}>
                      <div>
                        <strong>{item.name}</strong>
                        <p className="text-sm text-[#a99a85] mt-1">
                          Rs. {item.price.toLocaleString("en-PK")} each
                        </p>
                      </div>

                      <div className="quantity-controls">
                        <button type="button" onClick={() => updateQuantity(item.id, -1)}>−</button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => updateQuantity(item.id, 1)}>+</button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="!w-auto !px-3 !border-red-800 !text-red-300"
                        >
                          Remove
                        </button>
                      </div>

                      <span>
                        Rs. {(item.price * item.quantity).toLocaleString("en-PK")}
                      </span>
                    </div>
                  ))}

                  <div className="cart-total">
                    Total: Rs. {cartTotal.toLocaleString("en-PK")}
                  </div>

                  <button
                    type="button"
                    className="admin-primary cart-checkout-link"
                    onClick={checkout}
                  >
                    VIEW CART & CHECKOUT
                  </button>
                </>
              )}
            </div>
          )}

          {loadingMenu ? (
            <div className="empty-menu">Loading menu...</div>
          ) : dishes.length === 0 ? (
            <div className="empty-menu">No dishes are currently available.</div>
          ) : (
            <div className="dish-grid">
              {dishes.map((dish, index) => (
                <article className="dish-card" key={dish.id}>
                  {editingId === dish.id ? (
                    <form onSubmit={(e) => saveDish(e, dish.id)} className="w-full space-y-5">
                      <h4 className="text-xl font-serif text-[#e5c58e]">Edit Dish</h4>
                      {renderFields()}
                      <div className="flex flex-wrap gap-3">
                        <button type="submit" disabled={saving} className="admin-primary disabled:opacity-50">
                          {saving ? "SAVING..." : "SAVE CHANGES"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setForm(emptyForm);
                            resetDishImage();
                            setError("");
                          }}
                          disabled={saving}
                          className="admin-action"
                        >
                          CANCEL
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <img
                        className="dish-image"
                        src={dish.image_url || foodImages[index % foodImages.length]}
                        alt={dish.name}
                      />

                      <div className="dish-info">
                        <span className="dish-label">{dish.category || "ZESTIQUE SPECIAL"}</span>
                        <h3>{dish.name}</h3>
                        <p>{dish.description}</p>
                        <div className="dish-detail">{dish.detail}</div>


                                             {!isAdmin && !isWaiter && !checkingAuth && (
                          <button
                            type="button"
                            onClick={() => addToCart(dish)}
                            className="add-cart-button"
                          >
                            + ADD TO CART
                          </button>
                        )}
                      </div>

                      <div className="dish-price">
                        Rs. {Number(dish.price).toLocaleString("en-PK")}
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}

      
        </section>
                <section className="suggest-section" id="suggestions" style={isAdmin ? { display: "none" } : undefined}>
          <div className="suggest-box">
            <div className="section-heading">
              <span className="eyebrow">WE LISTEN</span>
              <h2>Your <em>Suggestions.</em></h2>
              <p>Tell us what we can improve in our menu, service or website.</p>
            </div>

            <form onSubmit={submitSuggestion} className="suggest-form">
              <div>
                <label className="admin-label">Topic</label>
                <select
                  className="admin-input"
                  value={sugCategory}
                  onChange={(e) => setSugCategory(e.target.value)}
                >
                  <option value="Menu">Menu</option>
                  <option value="Website">Website</option>
                  <option value="Service">Service</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="admin-label">Your suggestion</label>
                <textarea
                  className="admin-input"
                  rows={4}
                  maxLength={1000}
                  required
                  value={sugMessage}
                  onChange={(e) => setSugMessage(e.target.value)}
                  placeholder="Write your idea here..."
                />
              </div>

              {sugResult && (
                <p className={sugResult.ok ? "suggest-ok" : "suggest-bad"}>{sugResult.text}</p>
              )}

              <button type="submit" disabled={sugSending} className="admin-primary">
                {sugSending ? "SENDING..." : "SEND SUGGESTION"}
              </button>
            </form>
          </div>
        </section>
        <section className="memory-section" id="contact">
          <div className="memory-content">
            <span className="eyebrow">YOUR TABLE IS WAITING</span>
            <h2>Moments Made<br /><em>Beautiful.</em></h2>
            <p>
              Celebrate life's little moments with beautiful food,
              warm hospitality and an atmosphere designed to make
              you feel special.
            </p>
            <a href="#menu" className="gold-button">DISCOVER OUR MENU</a>
          </div>
        </section>
      </main>

      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        style={{ position: "fixed", right: 22, bottom: 22, zIndex: 40, width: 46, height: 46, border: "1px solid #9b8c6e", background: "#25292c", color: "#e0d0ad", fontSize: 20, boxShadow: "0 8px 24px rgba(0,0,0,.3)" }}
      >↑</button>

      <footer className="site-footer">
        <div className="footer-brand">Zestique.</div>
        <div className="footer-tagline">WHERE FLAVOR MEETS ELEGANCE</div>
        <div className="footer-links">
          <a href="#home">Home</a>
          <a href="#about">Our Story</a>
          <a href="#gallery">Experience</a>
          <a href="#menu">Menu</a>
          <a href="#contact">Contact</a>
        </div>
        <div className="copyright">© 2026 Zestique. All rights reserved.</div>
      </footer>
    </>
  );
}
