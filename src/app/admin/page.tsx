"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
type OrderItem = {
  id: number;
  menuItemId: number | null;
  name: string;
  quantity: number;
  unitPrice: number | string;
};

type Order = {
  id: number;
  user_id: string;
  customer_name: string;
  customer_email: string;
  phone: string;
  delivery_address: string;
  total: number | string;
  status: string;
  created_at: string;
  items: OrderItem[];
    customer_level?: string;
  completed_orders?: number;
  total_orders?: number;
  discount_percent?: number | string | null;
  discount_amount?: number | string | null;
};

type Dish = {
  id: number;
  name: string;
  description: string;
  detail: string;
  price: number | string;
  category: string | null;
  image_url?: string | null;
};
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <line x1="3" y1="3" x2="21" y2="21" />}
    </svg>
  );
}
type Section = "dashboard" | "orders" | "menu" | "staff" | "suggestions" | "customers";

type CustomerRow = {
  id: string;
  name: string;
  email: string;
  total_orders: number;
  completed_orders: number;
  total_spent: number;
  last_order_at: string | null;
  level: string;
  discount_percent: number;
  favourite: string | null;
};

type Suggestion = {
  id: number | string;
  name: string | null;
  email: string | null;
  category: string;
  message: string;
  status: string;
  created_at: string;
};
type StaffMember = {
  id: string;
  name: string;
  email: string;
  staff_code: string | null;
  is_active: boolean | null;
  require_password_change: boolean | null;
  last_login_at: string | null;
  created_at: string;
};
const validSections: Section[] = ["dashboard", "orders", "menu", "staff", "suggestions", "customers"];
const emptyDish = {
  name: "",
  category: "",
  description: "",
  detail: "",
  price: "",
};

export default function AdminPage() {
  const router = useRouter();

  const [activeSection, setActiveSection] = useState<Section>("dashboard");
  const [orders, setOrders] = useState<Order[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [showDishForm, setShowDishForm] = useState(false);
  const [editingDishId, setEditingDishId] = useState<number | null>(null);
  const [dishForm, setDishForm] = useState(emptyDish);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [savingDish, setSavingDish] = useState(false);
  const [deletingDishId, setDeletingDishId] = useState<number | null>(null);
  const [searchOrders, setSearchOrders] = useState("");
  const [orderFilter, setOrderFilter] = useState("All");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: "", email: "", password: "" });
  const [savingStaff, setSavingStaff] = useState(false);
  const [staffBusyId, setStaffBusyId] = useState<string | null>(null);
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionBusyId, setSuggestionBusyId] = useState<string | null>(null);
  const [suggestionFilter, setSuggestionFilter] = useState("All");
    const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerSort, setCustomerSort] = useState("orders");
    const [editMember, setEditMember] = useState<StaffMember | null>(null);
  const [editForm, setEditForm] = useState({ name: "", email: "" });
    const [showPwForm, setShowPwForm] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [showCur, setShowCur] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [pwError, setPwError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  async function loadOrders() {
    try {
      setLoading(true);
      setError("");

      const adminResponse = await fetch("/api/auth/me", { cache: "no-store" });
      const adminData = await adminResponse.json();

      if (!adminResponse.ok || adminData.isAdmin !== true) {
        router.replace("/");
        return;
      }

      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function loadDishes() {
    try {
      setMenuLoading(true);
      setError("");
      const response = await fetch("/api/menu", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Menu could not be loaded.");
      }

      setDishes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Menu loading failed.");
    } finally {
      setMenuLoading(false);
    }
  }
    function beginEditStaff(member: StaffMember) {
    setEditMember(member);
    setEditForm({ name: member.name, email: member.email });
    setShowStaffForm(false);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveStaffEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editMember) return;
    try {
      setStaffBusyId(editMember.id);
      setError("");
      setNotice("");
      const response = await fetch(`/api/admin/staff/${editMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_details", ...editForm }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Update failed.");
      setNotice(data.message || "Staff details updated.");
      setEditMember(null);
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setStaffBusyId(null);
    }
  }

  async function deleteStaff(member: StaffMember) {
    if (
      !window.confirm(
        `Delete ${member.name} (${member.email}) permanently? This cannot be undone.`
      )
    )
      return;
    try {
      setStaffBusyId(member.id);
      setError("");
      setNotice("");
      const response = await fetch(`/api/admin/staff/${member.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Delete failed.");
      setNotice(data.message || "Staff account deleted.");
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setStaffBusyId(null);
    }
  }
    async function handleAdminLogout() {
    try {
      setLoggingOut(true);
      await authClient.signOut();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      window.location.href = "/";
    }
  }

  function closePwForm() {
    setShowPwForm(false);
    setPwForm({ current: "", next: "", confirm: "" });
    setShowCur(false);
    setShowNew(false);
    setShowConf(false);
    setPwError("");
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPwError("");

    if (pwForm.next.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError("New passwords do not match.");
      return;
    }
    if (pwForm.current === pwForm.next) {
      setPwError("New password must be different from the current password.");
      return;
    }

    try {
      setChangingPw(true);
        const response = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.current,
          newPassword: pwForm.next,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Password could not be changed.");
      }
      closePwForm();
      setNotice("Password changed successfully.");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Unable to change password.");
    } finally {
      setChangingPw(false);
    }
  }
    async function loadSuggestions() {
    try {
      setSuggestionsLoading(true);
      const response = await fetch("/api/admin/suggestions", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load suggestions.");
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suggestions loading failed.");
    } finally {
      setSuggestionsLoading(false);
    }
  }

  async function setSuggestionStatus(id: number | string, status: "New" | "Reviewed") {
    try {
      setSuggestionBusyId(String(id));
      setError("");
      const response = await fetch(`/api/admin/suggestions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Update failed.");
      setSuggestions((current) =>
        current.map((item) => (String(item.id) === String(id) ? { ...item, status } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSuggestionBusyId(null);
    }
  }

  async function deleteSuggestion(id: number | string) {
    if (!window.confirm("Delete this suggestion permanently?")) return;
    try {
      setSuggestionBusyId(String(id));
      setError("");
      const response = await fetch(`/api/admin/suggestions/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Delete failed.");
      setSuggestions((current) => current.filter((item) => String(item.id) !== String(id)));
      setNotice("Suggestion deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSuggestionBusyId(null);
    }
  }
    async function loadCustomers() {
    try {
      setCustomersLoading(true);
      const response = await fetch("/api/admin/customers", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load customers.");
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Customers loading failed.");
    } finally {
      setCustomersLoading(false);
    }
  }

  const visibleCustomers = useMemo(() => {
    const term = customerSearch.trim().toLowerCase();
    const list = customers.filter(
      (c) =>
        !term ||
        (c.name || "").toLowerCase().includes(term) ||
        (c.email || "").toLowerCase().includes(term)
    );
    const sorted = [...list];
    if (customerSort === "spent") {
      sorted.sort((a, b) => b.total_spent - a.total_spent);
    } else if (customerSort === "recent") {
      sorted.sort(
        (a, b) =>
          new Date(b.last_order_at || 0).getTime() -
          new Date(a.last_order_at || 0).getTime()
      );
    } else {
      sorted.sort((a, b) => b.total_orders - a.total_orders);
    }
    return sorted;
  }, [customers, customerSearch, customerSort]);
    function changeSection(section: Section) {
    setActiveSection(section);
    window.history.replaceState(null, "", `#${section}`);
  }
  async function loadStaff() {
    try {
      setStaffLoading(true);
      const response = await fetch("/api/admin/staff", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load staff.");
      setStaff(Array.isArray(data.staff) ? data.staff : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Staff loading failed.");
    } finally {
      setStaffLoading(false);
    }
  }

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setSavingStaff(true);
      setError("");
      setNotice("");
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(staffForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to create waiter.");
      setStaffForm({ name: "", email: "", password: "" });
      setShowStaffForm(false);
      setNotice(`Waiter account created. Staff ID: ${data.staffCode}`);
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create waiter.");
    } finally {
      setSavingStaff(false);
    }
  }

  async function staffAction(
    member: StaffMember,
    action: "activate" | "deactivate" | "reset_password"
  ) {
    let password: string | undefined;

    if (action === "reset_password") {
      const input = window.prompt(
        `Enter a new password for ${member.name} (minimum 8 characters):`
      );
      if (!input) return;
      password = input;
    } else if (
      !window.confirm(
        `Are you sure you want to ${action} ${member.name}'s account?`
      )
    ) {
      return;
    }

    try {
      setStaffBusyId(member.id);
      setError("");
      setNotice("");
      const response = await fetch(`/api/admin/staff/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Action failed.");
      setNotice(data.message || "Done.");
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setStaffBusyId(null);
    }
  }
    useEffect(() => {
    void loadOrders();
    void loadDishes();
  }, []);

  useEffect(() => {
    const hash = window.location.hash.replace("#", "") as Section;
    if (validSections.includes(hash)) {
      setActiveSection(hash);
    }
  }, []);

   useEffect(() => {
    if (activeSection === "staff") {
      void loadStaff();
    }
    if (activeSection === "suggestions") {
      void loadSuggestions();
    }
  }, [activeSection]);
    useEffect(() => {
    if (activeSection !== "customers") return undefined;
    void loadCustomers();
    const timer = setInterval(() => void loadCustomers(), 30000);
    return () => clearInterval(timer);
  }, [activeSection]);
  const pendingCount = orders.filter(
    (order) => order.status.toLowerCase() === "pending"
  ).length;
  const completedCount = orders.filter(
    (order) => order.status.toLowerCase() === "completed"
  ).length;
  const otherCount = orders.length - pendingCount - completedCount;
  const totalRevenue = orders
    .filter((order) => order.status.toLowerCase() === "completed")
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  const filteredOrders = useMemo(() => {
    const term = searchOrders.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        orderFilter === "All" ||
        order.status.toLowerCase() === orderFilter.toLowerCase();
      const matchesSearch =
        !term ||
        String(order.id).includes(term) ||
        (order.customer_name || "").toLowerCase().includes(term) ||
        (order.customer_email || "").toLowerCase().includes(term) ||
        (order.phone || "").toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderFilter, searchOrders]);

  function formatPrice(amount: number | string) {
    return `Rs. ${Number(amount).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  async function updateOrderStatus(orderId: number, status: string) {
    const confirmed = window.confirm(
      `Are you sure you want to change Order #${orderId} to ${status}?`
    );
    if (!confirmed) return;

    try {
      setUpdatingId(orderId);
      setError("");
      setNotice("");
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order.");
      }

      setOrders((current) =>
        current.map((order) =>
          order.id === orderId ? { ...order, status } : order
        )
      );
      setNotice(`Order #${orderId} updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order update failed.");
    } finally {
      setUpdatingId(null);
    }
  }

  function resetDishForm() {
    setDishForm(emptyDish);
    setEditingDishId(null);
    setImageFile(null);
    setImageUrl("");
    setImagePreview("");
    setShowDishForm(false);
  }

  function beginEditDish(dish: Dish) {
    setEditingDishId(dish.id);
    setDishForm({
      name: dish.name || "",
      category: dish.category || "",
      description: dish.description || "",
      detail: dish.detail || "",
      price: String(dish.price ?? ""),
    });
    setImageFile(null);
    setImageUrl(dish.image_url || "");
    setImagePreview(dish.image_url || "");
    setShowDishForm(true);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadDishImage(): Promise<string | null> {
    if (!imageFile) return imageUrl || null;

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
      { method: "POST", body: uploadData }
    );
    const data = await response.json();

    if (!response.ok || !data.secure_url) {
      throw new Error(data.error?.message || "Image upload failed.");
    }
    return data.secure_url;
  }

  async function saveDish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !dishForm.name.trim() ||
      !dishForm.category.trim() ||
      !dishForm.description.trim() ||
      !dishForm.detail.trim() ||
      dishForm.price.trim() === "" ||
      !Number.isFinite(Number(dishForm.price)) ||
      Number(dishForm.price) < 0
    ) {
      setError("Please complete all dish fields with a valid price.");
      return;
    }

    try {
      setSavingDish(true);
      setError("");
      setNotice("");
      const uploadedImageUrl = await uploadDishImage();
      const isEditing = editingDishId !== null;
      const response = await fetch(
        isEditing ? `/api/menu/${editingDishId}` : "/api/menu",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...dishForm,
            price: Number(dishForm.price),
            image_url: uploadedImageUrl,
          }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || (isEditing ? "Dish update failed." : "Dish add failed.")
        );
      }

      resetDishForm();
      setNotice(isEditing ? "Dish updated successfully." : "New dish added successfully.");
      await loadDishes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save dish.");
    } finally {
      setSavingDish(false);
    }
  }

  async function deleteDish(id: number) {
    if (!window.confirm("Are you sure you want to delete this dish?")) return;

    try {
      setDeletingDishId(id);
      setError("");
      setNotice("");
      const response = await fetch(`/api/menu/${id}`, { method: "DELETE" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Dish could not be deleted.");
      }

      setDishes((current) => current.filter((dish) => dish.id !== id));
      setNotice("Dish deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete dish.");
    } finally {
      setDeletingDishId(null);
    }
  }

  function chooseImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be less than 10 MB.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  }
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAuthChecked(true), 0);
    return () => clearTimeout(timer);
  }, []);
  const navItems: { id: Section; label: string; icon: string; hint: string }[] = [
    { id: "dashboard", label: "Dashboard", icon: "▦", hint: "Overview" },
    { id: "orders", label: "Order Management", icon: "▤", hint: "Customer orders" },
    { id: "menu", label: "Menu Management", icon: "☷", hint: "Dishes & prices" },
    { id: "staff", label: "Staff Management", icon: "♙", hint: "Team access" },
        { id: "suggestions", label: "Suggestions", icon: "✎", hint: "Customer feedback" },
            { id: "customers", label: "Customers", icon: "☺", hint: "Orders & levels" },
  ];

  const pageTitle: Record<Section, string> = {
    dashboard: "Dashboard",
    orders: "Order Management",
    menu: "Menu Management",
    staff: "Staff Management",
    suggestions: "Suggestions",
    customers: "Customers",
  };

  if (!authChecked) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f5f2ec",
          color: "#8d693d",
          fontFamily: "Georgia, serif",
          letterSpacing: 2,
        }}
      >
        ZESTIQUE
      </main>
    );
  }

  return (
    <main className="z-admin">
      <aside className="z-sidebar">
        <div className="z-brand">
          <div className="z-brand-mark">Z</div>
          <div>
            <strong>ZESTIQUE</strong>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div className="z-side-label">WORKSPACE</div>
        <nav className="z-nav" aria-label="Admin navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`z-nav-item ${activeSection === item.id ? "active" : ""}`}
              onClick={() => {
                changeSection(item.id);
                setError("");
                setNotice("");
              }}
            >
              <span className="z-nav-icon">{item.icon}</span>
              <span className="z-nav-copy">
                <strong>{item.label}</strong>
                <small>{item.hint}</small>
              </span>
              <span className="z-nav-arrow">›</span>
            </button>
          ))}
        </nav>

        <div className="z-sidebar-bottom">
          <div className="z-admin-profile">
            <div className="z-avatar">A</div>
            <div><strong>Administrator</strong><small>Full access</small></div>
          </div>
                    <button className="z-back-home" onClick={() => router.push("/")}>
            ← Back to Website
          </button>
          <button className="z-back-home z-side-gap" onClick={() => setShowPwForm(true)}>
            🔒 Change Password
          </button>
          <button className="z-back-home z-side-gap z-logout" onClick={() => void handleAdminLogout()} disabled={loggingOut}>
            {loggingOut ? "Logging out…" : "⎋ Logout"}
          </button>
        </div>
      </aside>

      <section className="z-main">
        <header className="z-topbar">
          <div>
            <p className="z-eyebrow">ZESTIQUE / ADMIN PANEL</p>
            <h1>{pageTitle[activeSection]}</h1>
          </div>
          <div className="z-top-actions">
            <span className="z-live"><i /> Admin workspace</span>
            <button className="z-refresh" onClick={() => {
              void loadOrders();
              void loadDishes();
                  void loadCustomers();
            }} disabled={loading || menuLoading}>
              ↻ Refresh
            </button>
          </div>
        </header>

        {(error || notice) && (
          <div className={`z-alert ${error ? "error" : "success"}`}>
            <span>{error || notice}</span>
            <button onClick={() => { setError(""); setNotice(""); }}>×</button>
          </div>
        )}

        {activeSection === "dashboard" && (
          <>
            <div className="z-welcome">
              <div>
                <span className="z-welcome-kicker">YOUR RESTAURANT AT A GLANCE</span>
                <h2>Welcome back, Admin.</h2>
                <p>Here is what is happening at Zestique today.</p>
              </div>
              <div className="z-welcome-icon">✦</div>
            </div>

            <div className="z-stat-grid">
              <article className="z-stat-card">
                <div className="z-stat-top"><span>Total Orders</span><span className="z-stat-icon">▤</span></div>
                <strong>{loading ? "…" : orders.length}</strong>
                <small>All orders received</small>
              </article>
              <article className="z-stat-card">
                <div className="z-stat-top"><span>Pending Orders</span><span className="z-stat-icon amber">◷</span></div>
                <strong>{loading ? "…" : pendingCount}</strong>
                <small>Waiting to be completed</small>
              </article>
              <article className="z-stat-card">
                <div className="z-stat-top"><span>Completed Orders</span><span className="z-stat-icon green">✓</span></div>
                <strong>{loading ? "…" : completedCount}</strong>
                <small>Successfully completed</small>
              </article>
              <article className="z-stat-card">
                <div className="z-stat-top"><span>Menu Items</span><span className="z-stat-icon">☷</span></div>
                <strong>{menuLoading ? "…" : dishes.length}</strong>
                <small>Currently listed dishes</small>
              </article>
            </div>
            <section className="z-panel">
              <div className="z-panel-heading">
                <div><span className="z-eyebrow">YOUR VIP LIST</span><h3>Top Customers</h3></div>
                <button className="z-text-button" onClick={() => changeSection("customers")}>View all customers →</button>
              </div>
              {customers.length === 0 ? (
                <div className="z-empty">No customer orders yet.</div>
              ) : (
                <div className="z-recent-list">
                  {customers.slice(0, 5).map((c, index) => (
                    <div className="z-recent-row" key={c.id}>
                      <div className="z-order-symbol">{index + 1}</div>
                      <div className="z-recent-info"><strong>{c.name}</strong><small>{c.email}</small></div>
                      <strong className="z-recent-total">{c.total_orders} order(s)</strong>
                      <span className={`z-level ${c.level.toLowerCase()}`}>{c.level.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <div className="z-overview-grid">
              <section className="z-panel">
                <div className="z-panel-heading">
                  <div><span className="z-eyebrow">RECENT ACTIVITY</span><h3>Recent Orders</h3></div>
                  <button className="z-text-button" onClick={() => setActiveSection("orders")}>View all orders →</button>
                </div>
                {loading ? <div className="z-empty">Loading order history…</div> :
                  orders.length === 0 ? <div className="z-empty">No orders have been placed yet.</div> :
                  <div className="z-recent-list">
                    {[...orders].sort((a,b) => new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).slice(0,5).map((order) => (
                      <div className="z-recent-row" key={order.id}>
                        <div className="z-order-symbol">#{order.id}</div>
                        <div className="z-recent-info"><strong>{order.customer_name || "Customer"}</strong><small>{new Date(order.created_at).toLocaleString("en-PK")}</small></div>
                        <strong className="z-recent-total">{formatPrice(order.total)}</strong>
                        <span className={`z-status ${order.status.toLowerCase() === "completed" ? "done" : "pending"}`}>{order.status}</span>
                      </div>
                    ))}
                  </div>
                }
              </section>

              
            </div>
          </>
        )}

        {activeSection === "orders" && (
          <section className="z-panel">
            <div className="z-panel-heading z-orders-heading">
              <div><span className="z-eyebrow">CUSTOMER ACTIVITY</span><h3>Complete Order History</h3><p>Every customer order is listed here, newest orders included after refresh.</p></div>
              <button className="z-refresh" onClick={() => void loadOrders()} disabled={loading}>{loading ? "Loading…" : "↻ Refresh Orders"}</button>
            </div>
            <div className="z-order-tools">
              <input value={searchOrders} onChange={(e) => setSearchOrders(e.target.value)} placeholder="Search order, customer, email or phone…" />
              <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)}>
                <option>All</option><option>Pending</option><option>Completed</option>
              </select>
            </div>
            <div className="z-order-summary">
              <span>{filteredOrders.length} order(s) shown</span>
              <span>Pending: <b>{pendingCount}</b></span>
              <span>Completed: <b>{completedCount}</b></span>
            </div>
            {loading ? <div className="z-empty">Loading complete order history…</div> :
              filteredOrders.length === 0 ? <div className="z-empty">No matching orders found.</div> :
              <div className="z-orders-list">
                {filteredOrders.map((order) => (
                  <article className="z-order-card" key={order.id}>
                    <div className="z-order-card-head">
                      <div><span className="z-eyebrow">ORDER #{order.id}</span><h4>{order.customer_name || "Customer"}</h4>
                      {order.customer_level && (
                        <div className="z-cust-row">
                          <span className={`z-level ${order.customer_level.toLowerCase()}`}>{order.customer_level.toUpperCase()}</span>
                          <span className="z-cust-meta">{order.completed_orders ?? 0} completed order(s)</span>
                          {Number(order.discount_amount || 0) > 0 && (
                            <span className="z-cust-discount">{Number(order.discount_percent)}% loyalty discount applied (− {formatPrice(Number(order.discount_amount))})</span>
                          )}
                        </div>
                      )}<small>{new Date(order.created_at).toLocaleString("en-PK")}</small></div>
                      <span className={`z-status ${order.status.toLowerCase() === "completed" ? "done" : "pending"}`}>{order.status}</span>
                    </div>
                    <div className="z-customer-grid">
                      <div><small>Email</small><strong>{order.customer_email || "Not provided"}</strong></div>
                      <div><small>Phone</small><strong>{order.phone || "Not provided"}</strong></div>
                      <div className="address"><small>Delivery Address</small><strong>{order.delivery_address || "Not provided"}</strong></div>
                    </div>
                    <div className="z-items">
                      <strong>Ordered Items</strong>
                      {order.items?.map((item) => <div className="z-item-row" key={item.id}><span>{item.name} × {item.quantity}</span><span>{formatPrice(Number(item.unitPrice) * item.quantity)}</span></div>)}
                    </div>
                    <div className="z-order-foot"><div><small>Order Total</small><strong>{formatPrice(order.total)}</strong></div>
                      {order.status.toLowerCase() === "pending" ?
                        <button className="z-primary-button" onClick={() => void updateOrderStatus(order.id, "Completed")} disabled={updatingId === order.id}>{updatingId === order.id ? "Updating…" : "Mark as Completed"}</button> :
                        <button className="z-secondary-button" onClick={() => void updateOrderStatus(order.id, "Pending")} disabled={updatingId === order.id}>{updatingId === order.id ? "Updating…" : "Reopen Order"}</button>}
                    </div>
                  </article>
                ))}
              </div>
            }
          </section>
        )}

        {activeSection === "menu" && (
          <section className="z-panel">
            <div className="z-panel-heading">
              <div><span className="z-eyebrow">RESTAURANT CATALOGUE</span><h3>Menu Management</h3><p>Add new dishes, update prices and details, or remove unavailable dishes.</p></div>
              <button className="z-primary-button" onClick={() => { resetDishForm(); setShowDishForm(true); }}>＋ Add New Dish</button>
            </div>

            {showDishForm && (
              <form className="z-dish-form" onSubmit={saveDish}>
                <div className="z-form-title"><h4>{editingDishId ? "Edit Dish" : "Add a New Dish"}</h4><button type="button" onClick={resetDishForm}>×</button></div>
                <div className="z-form-grid">
                  <label>Dish Name<input value={dishForm.name} onChange={(e) => setDishForm({...dishForm, name:e.target.value})} required /></label>
                  <label>Category<input value={dishForm.category} onChange={(e) => setDishForm({...dishForm, category:e.target.value})} required /></label>
                  <label>Price (Rs.)<input type="number" min="0" step="0.01" value={dishForm.price} onChange={(e) => setDishForm({...dishForm, price:e.target.value})} required /></label>
                  <label className="wide">Short Description<input value={dishForm.description} onChange={(e) => setDishForm({...dishForm, description:e.target.value})} required /></label>
                  <label className="wide">Full Detail<textarea value={dishForm.detail} onChange={(e) => setDishForm({...dishForm, detail:e.target.value})} rows={3} required /></label>
                  <label className="wide">Dish Image (optional, max 10 MB)<input type="file" accept="image/*" onChange={(e) => chooseImage(e.target.files?.[0])} /></label>
                </div>
                {imagePreview && <img className="z-image-preview" src={imagePreview} alt="Dish preview" />}
                <div className="z-form-actions"><button type="button" className="z-secondary-button" onClick={resetDishForm}>Cancel</button><button className="z-primary-button" type="submit" disabled={savingDish}>{savingDish ? "Saving…" : editingDishId ? "Save Changes" : "Add Dish"}</button></div>
              </form>
            )}

            {menuLoading ? <div className="z-empty">Loading menu…</div> :
              dishes.length === 0 ? <div className="z-empty">No menu items found.</div> :
              <div className="z-dish-grid">
                {dishes.map((dish) => (
                  <article className="z-dish-card" key={dish.id}>
                    {dish.image_url ? <img src={dish.image_url} alt={dish.name} /> : <div className="z-no-image">Z</div>}
                    <div className="z-dish-content"><span className="z-dish-category">{dish.category || "Uncategorized"}</span><h4>{dish.name}</h4><p>{dish.description}</p><strong>{formatPrice(dish.price)}</strong>
                      <div className="z-dish-actions"><button onClick={() => beginEditDish(dish)}>Edit Dish</button><button className="delete" onClick={() => void deleteDish(dish.id)} disabled={deletingDishId === dish.id}>{deletingDishId === dish.id ? "Deleting…" : "Delete"}</button></div>
                    </div>
                  </article>
                ))}
              </div>
            }
          </section>
        )}
                {activeSection === "customers" && (
          <section className="z-panel">
            <div className="z-panel-heading">
              <div>
                <span className="z-eyebrow">CUSTOMER INSIGHTS</span>
                <h3>Customers</h3>
                <p>Who orders the most, and which level each customer has reached. Updates every 30 seconds.</p>
              </div>
              <button className="z-refresh" onClick={() => void loadCustomers()} disabled={customersLoading}>
                {customersLoading ? "Loading…" : "↻ Refresh"}
              </button>
            </div>

            <div className="z-order-tools">
              <input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search by name or email…" />
              <select value={customerSort} onChange={(e) => setCustomerSort(e.target.value)}>
                <option value="orders">Most orders</option>
                <option value="spent">Highest spending</option>
                <option value="recent">Most recent order</option>
              </select>
            </div>

            <div className="z-order-summary">
              <span>Customers: <b>{visibleCustomers.length}</b></span>
              <span>Gold: <b>{customers.filter((c) => c.level === "Gold").length}</b></span>
              <span>Silver: <b>{customers.filter((c) => c.level === "Silver").length}</b></span>
            </div>

            {customersLoading && customers.length === 0 ? (
              <div className="z-empty">Loading customers…</div>
            ) : visibleCustomers.length === 0 ? (
              <div className="z-empty">No customers with orders found.</div>
            ) : (
              <div className="z-table-wrap">
                <table className="z-table">
                  <thead>
                    <tr>
                      <th>CUSTOMER</th>
                      <th>ORDERS</th>
                      <th>COMPLETED</th>
                      <th>SPENT (COMPLETED)</th>
                      <th>LEVEL</th>
                      <th>FAVOURITE DISH</th>
                      <th>LAST ORDER</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCustomers.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong><small>{c.email}</small></td>
                        <td>{c.total_orders}</td>
                        <td>{c.completed_orders}</td>
                        <td>{formatPrice(c.total_spent)}</td>
                        <td>
                          <span className={`z-level ${c.level.toLowerCase()}`}>{c.level.toUpperCase()}</span>
                          {c.discount_percent > 0 && <small>{c.discount_percent}% off</small>}
                        </td>
                        <td>{c.favourite || "—"}</td>
                        <td>{c.last_order_at ? new Date(c.last_order_at).toLocaleString("en-PK") : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        {activeSection === "suggestions" && (
          <section className="z-panel">
            <div className="z-panel-heading">
              <div>
                <span className="z-eyebrow">CUSTOMER FEEDBACK</span>
                <h3>Suggestions</h3>
                <p>Ideas from customers to improve the menu, service and website.</p>
              </div>
              <button className="z-refresh" onClick={() => void loadSuggestions()} disabled={suggestionsLoading}>
                {suggestionsLoading ? "Loading…" : "↻ Refresh"}
              </button>
            </div>

            <div className="z-order-tools">
              <select value={suggestionFilter} onChange={(e) => setSuggestionFilter(e.target.value)}>
                <option>All</option>
                <option>New</option>
                <option>Reviewed</option>
              </select>
            </div>

            <div className="z-order-summary">
              <span>Total: <b>{suggestions.length}</b></span>
              <span>New: <b>{suggestions.filter((s) => s.status === "New").length}</b></span>
              <span>Reviewed: <b>{suggestions.filter((s) => s.status === "Reviewed").length}</b></span>
            </div>

            {suggestionsLoading ? (
              <div className="z-empty">Loading suggestions…</div>
            ) : suggestions.filter((s) => suggestionFilter === "All" || s.status === suggestionFilter).length === 0 ? (
              <div className="z-empty">No suggestions found.</div>
            ) : (
              <div className="z-staff-list">
                {suggestions
                  .filter((s) => suggestionFilter === "All" || s.status === suggestionFilter)
                  .map((item) => (
                    <article className="z-staff-card z-suggestion-card" key={String(item.id)}>
                      <div className="z-suggestion-body">
                        <div className="z-suggestion-head">
                          <span className="z-role-tag admin">{item.category.toUpperCase()}</span>
                          <span className={`z-status ${item.status === "Reviewed" ? "done" : "pending"}`}>{item.status}</span>
                        </div>
                        <p className="z-suggestion-text">{item.message}</p>
                        <small className="z-suggestion-meta">
                          {item.name || "Guest"}
                          {item.email ? ` · ${item.email}` : ""} · {new Date(item.created_at).toLocaleString("en-PK")}
                        </small>
                      </div>
                      <div className="z-staff-actions">
                        {item.status === "New" ? (
                          <button className="z-primary-button" disabled={suggestionBusyId === String(item.id)} onClick={() => void setSuggestionStatus(item.id, "Reviewed")}>
                            Mark as Reviewed
                          </button>
                        ) : (
                          <button className="z-secondary-button" disabled={suggestionBusyId === String(item.id)} onClick={() => void setSuggestionStatus(item.id, "New")}>
                            Mark as New
                          </button>
                        )}
                        <button className="z-secondary-button danger" disabled={suggestionBusyId === String(item.id)} onClick={() => void deleteSuggestion(item.id)}>
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
            )}
          </section>
        )}
        {activeSection === "staff" && (
          <section className="z-panel">
            <div className="z-panel-heading">
              <div>
                <span className="z-eyebrow">TEAM & PERMISSIONS</span>
                <h3>Staff Management</h3>
                <p>Create waiter accounts, control access and reset passwords.</p>
              </div>
              <button
                className="z-primary-button"
                onClick={() => setShowStaffForm((v) => !v)}
              >
                ＋ Add Waiter
              </button>
            </div>

            {showStaffForm && (
              <form className="z-dish-form" onSubmit={createStaff}>
                <div className="z-form-title">
                  <h4>New Waiter Account</h4>
                  <button type="button" onClick={() => setShowStaffForm(false)}>×</button>
                </div>
                <div className="z-form-grid">
                  <label>Full Name
                    <input value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} required />
                  </label>
                  <label>Email
                    <input type="email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} required />
                  </label>
                  <label className="wide">Temporary Password (min 8 characters)
                    <input type="text" minLength={8} value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} required />
                  </label>
                </div>
                <div className="z-form-actions">
                  <button type="button" className="z-secondary-button" onClick={() => setShowStaffForm(false)}>Cancel</button>
                  <button className="z-primary-button" type="submit" disabled={savingStaff}>{savingStaff ? "Creating…" : "Create Waiter"}</button>
                </div>
              </form>
            )}
            {editMember && (
              <form className="z-dish-form" onSubmit={saveStaffEdit}>
                <div className="z-form-title">
                  <h4>Edit Staff: {editMember.staff_code || editMember.name}</h4>
                  <button type="button" onClick={() => setEditMember(null)}>×</button>
                </div>
                <div className="z-form-grid">
                  <label>Full Name
                    <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                  </label>
                  <label>Email
                    <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
                  </label>
                </div>
                <div className="z-form-actions">
                  <button type="button" className="z-secondary-button" onClick={() => setEditMember(null)}>Cancel</button>
                  <button className="z-primary-button" type="submit" disabled={staffBusyId === editMember.id}>Save Changes</button>
                </div>
              </form>
            )}
            {staffLoading ? (
              <div className="z-empty">Loading staff…</div>
            ) : staff.length === 0 ? (
              <div className="z-empty">No waiter accounts yet.</div>
            ) : (
              <div className="z-staff-list">
                {staff.map((member) => (
                  <article className="z-staff-card" key={member.id}>
                    <div className="z-staff-info">
                      <div className="z-avatar">{member.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <strong>{member.name}</strong>
                        <small>{member.email}</small>
                        <small>
                          Staff ID: {member.staff_code || "Not assigned"} · Last login:{" "}
                          {member.last_login_at
                            ? new Date(member.last_login_at).toLocaleString("en-PK")
                            : "Never"}
                        </small>
                      </div>
                    </div>
                    <div className="z-staff-actions">
                      <span className={`z-status ${member.is_active ? "done" : "pending"}`}>
                        {member.is_active ? "Active" : member.is_active === false ? "Deactivated" : "No profile"}
                      </span>
                      <button className="z-secondary-button" disabled={staffBusyId === member.id} onClick={() => void staffAction(member, "reset_password")}>
                        Reset Password
                      </button>
                                            <button className="z-secondary-button" disabled={staffBusyId === member.id} onClick={() => beginEditStaff(member)}>
                        Edit
                      </button>
                      <button className="z-secondary-button danger" disabled={staffBusyId === member.id} onClick={() => void deleteStaff(member)}>
                        Delete
                      </button>
                      {member.is_active ? (
                        <button className="z-secondary-button danger" disabled={staffBusyId === member.id} onClick={() => void staffAction(member, "deactivate")}>
                          Deactivate
                        </button>
                      ) : (
                        <button className="z-primary-button" disabled={staffBusyId === member.id || member.is_active === null} onClick={() => void staffAction(member, "activate")}>
                          Activate
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </section>
      {showPwForm && (
        <div className="z-modal-overlay">
          <form className="z-modal" onSubmit={handleChangePassword}>
            <div className="z-form-title">
              <h4>Change Password</h4>
              <button type="button" onClick={closePwForm}>×</button>
            </div>

            {pwError && <div className="z-alert error"><span>{pwError}</span></div>}

            <div className="z-form-grid z-one-col">
              <label>Current Password
                <div className="z-pw-wrap">
                  <input type={showCur ? "text" : "password"} autoComplete="current-password" value={pwForm.current} onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} required />
                  <button type="button" className="z-eye" aria-label="Show or hide password" onClick={() => setShowCur((v) => !v)}><EyeIcon off={showCur} /></button>
                </div>
              </label>
              <label>New Password (min 8 characters)
                <div className="z-pw-wrap">
                  <input type={showNew ? "text" : "password"} autoComplete="new-password" minLength={8} value={pwForm.next} onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })} required />
                  <button type="button" className="z-eye" aria-label="Show or hide password" onClick={() => setShowNew((v) => !v)}><EyeIcon off={showNew} /></button>
                </div>
              </label>
              <label>Confirm New Password
                <div className="z-pw-wrap">
                  <input type={showConf ? "text" : "password"} autoComplete="new-password" minLength={8} value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} required />
                  <button type="button" className="z-eye" aria-label="Show or hide password" onClick={() => setShowConf((v) => !v)}><EyeIcon off={showConf} /></button>
                </div>
              </label>
            </div>

            <div className="z-form-actions">
              <button type="button" className="z-secondary-button" onClick={closePwForm}>Cancel</button>
              <button className="z-primary-button" type="submit" disabled={changingPw}>{changingPw ? "Updating…" : "Update Password"}</button>
            </div>
          </form>
        </div>
      )}
      <style jsx>{`
        .z-admin{min-height:100vh;display:flex;background:#f5f2ec;color:#30271f;font-family:Arial,sans-serif}
        .z-sidebar{width:265px;flex-shrink:0;background:#211b17;color:#f8f3eb;padding:28px 17px;display:flex;flex-direction:column;min-height:100vh;position:sticky;top:0;height:100vh;overflow-y:auto}
                .z-sidebar::-webkit-scrollbar{width:6px}.z-sidebar::-webkit-scrollbar-thumb{background:#ffffff25;border-radius:6px}
        .z-brand{display:flex;align-items:center;gap:12px;padding:2px 10px 36px;border-bottom:1px solid #ffffff18}
        .z-brand-mark{width:42px;height:42px;border-radius:13px;background:#b58a51;color:#211b17;display:grid;place-items:center;font-family:Georgia,serif;font-size:25px;font-weight:bold}
        .z-brand strong{display:block;font-family:Georgia,serif;letter-spacing:2px;font-size:16px}
        .z-brand span{display:block;color:#bca98f;font-size:9px;letter-spacing:2px;margin-top:5px}
        .z-side-label{font-size:9px;letter-spacing:2px;color:#988978;margin:29px 11px 12px;font-weight:bold}
        .z-nav{display:grid;gap:7px}
        .z-nav-item{width:100%;border:0;background:transparent;color:#c9bfb2;display:flex;align-items:center;gap:11px;text-align:left;padding:12px 11px;border-radius:10px;cursor:pointer;transition:.2s}
        .z-nav-item:hover{background:#ffffff0d;color:#fff}
        .z-nav-item.active{background:#b58a51;color:#211b17}
        .z-nav-icon{width:25px;text-align:center;font-size:20px}
        .z-nav-copy{flex:1}.z-nav-copy strong{display:block;font-size:12px}.z-nav-copy small{display:block;font-size:10px;margin-top:4px;opacity:.7}
        .z-nav-arrow{font-size:20px}
        .z-sidebar-bottom{margin-top:auto}
        .z-admin-profile{border-top:1px solid #ffffff18;padding:20px 5px 16px;display:flex;align-items:center;gap:10px}
        .z-avatar{width:35px;height:35px;border-radius:50%;background:#b58a51;color:#211b17;display:grid;place-items:center;font-weight:bold}
        .z-admin-profile strong,.z-admin-profile small{display:block}.z-admin-profile strong{font-size:11px}.z-admin-profile small{font-size:10px;color:#bca98f;margin-top:4px}
        .z-back-home{width:100%;padding:11px;border:1px solid #ffffff30;background:transparent;color:#d9cbbb;border-radius:8px;cursor:pointer;font-size:11px}.z-back-home:hover{background:#ffffff10}
        .z-main{flex:1;min-width:0;padding:34px 38px 55px;max-width:1600px;margin:0 auto}
        .z-topbar{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:28px}
        .z-eyebrow{font-size:9px;letter-spacing:2px;color:#a27a43;font-weight:bold;margin:0}
        .z-topbar h1{font-family:Georgia,serif;font-size:30px;font-weight:normal;margin:7px 0 0}
        .z-top-actions{display:flex;align-items:center;gap:15px}.z-live{font-size:10px;color:#746b60}.z-live i{display:inline-block;width:7px;height:7px;background:#4f9569;border-radius:50%;margin-right:6px}
        .z-refresh,.z-secondary-button{border:1px solid #ded5c9;background:#fff;color:#46392b;padding:10px 14px;border-radius:7px;font-size:11px;font-weight:bold;cursor:pointer}
        button:disabled{opacity:.55;cursor:not-allowed}
        .z-welcome{background:#2b211a;color:#fff5e8;border-radius:13px;padding:29px 32px;display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;overflow:hidden}
        .z-welcome-kicker{font-size:9px;letter-spacing:2px;color:#d0ad78}.z-welcome h2{font-family:Georgia,serif;font-size:26px;font-weight:normal;margin:10px 0 7px}.z-welcome p{font-size:12px;color:#c9bcae;margin:0}
        .z-welcome-icon{font-size:60px;color:#b58a51;padding:0 20px}
        .z-stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:20px}
        .z-stat-card,.z-panel{background:#fff;border:1px solid #ebe5dc;border-radius:12px;box-shadow:0 4px 18px #32231308}
        .z-stat-card{padding:19px}.z-stat-top{display:flex;align-items:center;justify-content:space-between;color:#776e63;font-size:11px}.z-stat-icon{width:30px;height:30px;border-radius:9px;background:#f4eee5;color:#8d693d;display:grid;place-items:center;font-size:16px}.z-stat-icon.amber{background:#fff2dc;color:#a16d24}.z-stat-icon.green{background:#e7f4e9;color:#438354}
        .z-stat-card>strong{display:block;font-family:Georgia,serif;font-size:31px;margin:13px 0 5px}.z-stat-card>small{color:#9a9186;font-size:10px}
        .z-overview-grid{
  display:grid;
  grid-template-columns:minmax(0,1fr);
  gap:18px;
  width:100%;
}
.z-overview-grid>.z-panel{
  width:100%;
  min-width:0;
}
        .z-panel{padding:24px;margin-bottom:18px}.z-panel-heading{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:20px}.z-panel-heading h3{font-family:Georgia,serif;font-weight:normal;font-size:21px;margin:7px 0 0}.z-panel-heading p{font-size:11px;color:#91877c;margin:7px 0 0}
        .z-text-button{border:0;background:transparent;color:#9b713e;font-weight:bold;font-size:10px;cursor:pointer}
        .z-recent-list{display:grid}.z-recent-row{display:flex;align-items:center;gap:11px;padding:13px 0;border-top:1px solid #f0ece6}.z-order-symbol{width:38px;height:38px;border-radius:9px;background:#f5f0e8;display:grid;place-items:center;color:#8d693d;font-size:11px;font-weight:bold}.z-recent-info{flex:1;min-width:0}.z-recent-info strong,.z-recent-info small{display:block}.z-recent-info strong{font-size:11px}.z-recent-info small{font-size:9px;color:#a29a90;margin-top:4px}.z-recent-total{font-size:10px;white-space:nowrap}
        .z-status{display:inline-block;padding:6px 9px;border-radius:20px;font-size:9px;font-weight:bold;white-space:nowrap}.z-status.pending{background:#fff2dc;color:#9b6a25}.z-status.done{background:#e6f3e8;color:#3e8051}
        .z-quick-panel h3{margin-bottom:15px}.z-quick-panel>button{width:100%;border:0;border-top:1px solid #f0ece6;background:transparent;display:flex;align-items:center;gap:12px;text-align:left;padding:14px 0;cursor:pointer;color:#51463a}.z-quick-panel>button>span{width:34px;height:34px;border-radius:9px;background:#f5f0e8;display:grid;place-items:center;color:#956d3d;font-size:17px}.z-quick-panel>button div{flex:1}.z-quick-panel>button strong,.z-quick-panel>button small{display:block}.z-quick-panel>button strong{font-size:11px}.z-quick-panel>button small{font-size:9px;color:#a1988e;margin-top:4px}.z-quick-panel>button b{color:#a27a43}.z-mini-summary{border-top:1px solid #eee8df;padding-top:15px;display:flex;justify-content:space-between;color:#948a7e;font-size:10px}.z-mini-summary strong{color:#3d3329}
        .z-empty{padding:35px 15px;text-align:center;color:#9b9287;font-size:12px;background:#fcfbf9;border:1px dashed #e8e0d5;border-radius:9px}
        .z-alert{padding:12px 15px;border-radius:8px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;font-size:12px}.z-alert button{border:0;background:transparent;font-size:19px;cursor:pointer}.z-alert.error{background:#fff0ed;color:#a23d2e}.z-alert.success{background:#edf7ee;color:#3d7748}
        .z-orders-heading{align-items:flex-start}.z-order-tools{display:flex;gap:10px;margin-bottom:13px}.z-order-tools input,.z-order-tools select,.z-form-grid input,.z-form-grid textarea{border:1px solid #e6dfd5;background:#fffdfa;border-radius:7px;padding:11px 12px;font-size:11px;color:#3c332a;outline:none}.z-order-tools input{flex:1}.z-order-tools select{min-width:135px}.z-order-summary{display:flex;gap:20px;color:#948a7e;font-size:10px;padding:10px 0 17px}.z-order-summary b{color:#4a3b2d}
        .z-orders-list{display:grid;gap:14px}.z-order-card{border:1px solid #eee8df;border-radius:10px;padding:19px}.z-order-card-head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #f0ece6;padding-bottom:14px}.z-order-card-head h4{font-family:Georgia,serif;font-weight:normal;font-size:18px;margin:6px 0}.z-order-card-head small{color:#9b9287;font-size:9px}
        .z-customer-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px 0}.z-customer-grid div small,.z-order-foot small{display:block;color:#9a9186;font-size:9px;margin-bottom:5px}.z-customer-grid strong{font-size:10px;overflow-wrap:anywhere}.z-customer-grid .address{grid-column:1/-1}
        .z-items{border-top:1px solid #f0ece6;padding-top:13px}.z-items>strong{display:block;font-size:11px;margin-bottom:9px}.z-item-row{display:flex;justify-content:space-between;gap:15px;padding:5px 0;font-size:10px;color:#746b60}
        .z-order-foot{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #f0ece6;margin-top:13px;padding-top:14px}.z-order-foot>div>strong{font-family:Georgia,serif;font-size:18px}.z-primary-button{border:0;background:#33251d;color:#fff;padding:11px 15px;border-radius:7px;font-size:10px;font-weight:bold;cursor:pointer}.z-primary-button:hover{background:#8b663b}
        .z-dish-form{background:#fcfaf6;border:1px solid #e9e0d4;border-radius:10px;padding:19px;margin-bottom:22px}.z-form-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}.z-form-title h4{font-family:Georgia,serif;font-weight:normal;font-size:17px;margin:0}.z-form-title button{border:0;background:transparent;font-size:22px;cursor:pointer}.z-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.z-form-grid label{display:grid;gap:6px;font-size:10px;color:#74695d;font-weight:bold}.z-form-grid .wide{grid-column:1/-1}.z-form-grid textarea{resize:vertical}.z-image-preview{display:block;width:130px;height:100px;object-fit:cover;border-radius:8px;margin-top:13px}.z-form-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:17px}
        .z-dish-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.z-dish-card{border:1px solid #eee8df;border-radius:10px;overflow:hidden;background:#fff}.z-dish-card>img,.z-no-image{width:100%;height:145px;object-fit:cover}.z-no-image{display:grid;place-items:center;background:#eee6da;color:#98734a;font-family:Georgia,serif;font-size:38px}.z-dish-content{padding:14px}.z-dish-category{font-size:8px;text-transform:uppercase;letter-spacing:1.5px;color:#a17b4c}.z-dish-content h4{font-family:Georgia,serif;font-size:16px;font-weight:normal;margin:7px 0}.z-dish-content p{font-size:10px;line-height:1.5;color:#8d8479;min-height:30px}.z-dish-content>strong{font-size:12px}.z-dish-actions{display:flex;gap:8px;margin-top:13px}.z-dish-actions button{flex:1;border:1px solid #ded5c9;background:#fff;padding:8px 5px;border-radius:6px;font-size:9px;cursor:pointer}.z-dish-actions button.delete{color:#a43f32;border-color:#efd8d3}
        .z-staff-list{display:grid;gap:12px}.z-staff-card{display:flex;justify-content:space-between;align-items:center;gap:15px;border:1px solid #eee8df;border-radius:10px;padding:16px;flex-wrap:wrap}.z-staff-info{display:flex;align-items:center;gap:12px}.z-staff-info strong,.z-staff-info small{display:block}.z-staff-info strong{font-size:13px}.z-staff-info small{font-size:10px;color:#9b9287;margin-top:4px}.z-staff-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.z-secondary-button.danger{color:#a43f32;border-color:#efd8d3}
                .z-side-gap{margin-top:8px}.z-logout{color:#e8a39a;border-color:#e8a39a50}.z-logout:hover{background:#a43f3230}
        .z-modal-overlay{position:fixed;inset:0;background:#000000a0;display:grid;place-items:center;z-index:100;padding:16px}
        .z-modal{background:#fff;border-radius:12px;padding:24px;width:100%;max-width:430px;max-height:90vh;overflow-y:auto}
        .z-one-col{grid-template-columns:1fr}
        .z-pw-wrap{position:relative;display:block}.z-pw-wrap input{width:100%;padding-right:42px}
        .z-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#8d693d;cursor:pointer;padding:6px;display:grid;place-items:center}
        .z-suggestion-card{align-items:flex-start}.z-suggestion-body{flex:1;min-width:240px}.z-suggestion-head{display:flex;align-items:center;gap:10px;margin-bottom:9px}.z-suggestion-text{font-size:12px;color:#46392b;line-height:1.7;margin:0 0 9px;white-space:pre-wrap;overflow-wrap:anywhere}.z-suggestion-meta{font-size:10px;color:#9b9287}
                .z-level{display:inline-block;padding:4px 9px;border-radius:20px;font-size:9px;font-weight:bold;letter-spacing:.5px;white-space:nowrap}.z-level.bronze{background:#f3e3d3;color:#8a5428}.z-level.silver{background:#e8eaec;color:#5b6166}.z-level.gold{background:#f8ecc9;color:#8a6410}
        .z-cust-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:2px 0 6px}.z-cust-meta{font-size:10px;color:#8d8479}.z-cust-discount{font-size:10px;color:#3e8051;font-weight:bold}
        .z-table-wrap{overflow-x:auto}.z-table{width:100%;border-collapse:collapse;font-size:11px}.z-table th{text-align:left;font-size:9px;letter-spacing:1px;color:#a27a43;padding:10px 8px;border-bottom:1px solid #eee8df;white-space:nowrap}.z-table td{padding:12px 8px;border-bottom:1px solid #f3efe8;vertical-align:middle}.z-table td small{display:block;color:#9b9287;font-size:10px;margin-top:3px}
        @media(max-width:1050px){.z-stat-grid{grid-template-columns:repeat(2,1fr)}.z-overview-grid{grid-template-columns:1fr}.z-dish-grid{grid-template-columns:repeat(2,1fr)}}
        @media(max-width:720px){.z-admin{display:block}.z-sidebar{position:relative;width:100%;height:auto;min-height:0;padding:15px}.z-brand{padding-bottom:14px}.z-side-label{margin-top:15px}.z-nav{grid-template-columns:1fr 1fr}.z-nav-item{padding:9px 7px}.z-nav-copy strong{font-size:10px}.z-nav-copy small{font-size:8px}.z-nav-arrow{display:none}.z-sidebar-bottom{margin-top:14px}.z-admin-profile{padding:12px 5px}.z-main{padding:22px 13px}.z-topbar{align-items:flex-start}.z-topbar h1{font-size:25px}.z-top-actions{align-items:flex-end;flex-direction:column;gap:7px}.z-live{display:none}.z-welcome{padding:22px}.z-welcome h2{font-size:22px}.z-stat-grid{gap:9px}.z-stat-card{padding:14px}.z-stat-card>strong{font-size:25px}.z-panel{padding:16px}.z-panel-heading{align-items:flex-start;flex-direction:column}.z-recent-row{flex-wrap:wrap}.z-recent-total{margin-left:auto}.z-order-tools{flex-direction:column}.z-order-summary{gap:10px;flex-wrap:wrap}.z-dish-grid{grid-template-columns:1fr}.z-form-grid{grid-template-columns:1fr}.z-form-grid .wide{grid-column:auto}.z-order-foot{align-items:flex-start;flex-direction:column;gap:12px}.z-order-foot button{width:100%}.z-permission-cards{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}