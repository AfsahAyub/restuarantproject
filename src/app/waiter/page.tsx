
"use client";

import { useEffect, useState } from "react";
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
  discount_percent?: number | string | null;
  discount_amount?: number | string | null;
};

export default function WaiterPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  async function loadOrders() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/auth/me", {
        cache: "no-store",
      });

      const userData = await response.json();

      if (!userData.isAdmin) {
        // Admin check ke baad waiter ko server-side orders API se verify karenge.
        const ordersResponse = await fetch("/api/admin/orders", {
          cache: "no-store",
        });

        if (ordersResponse.status === 401) {
          router.replace("/");
          return;
        }

        const ordersData = await ordersResponse.json();

        if (!ordersResponse.ok) {
          throw new Error(ordersData.message || "Unable to load orders.");
        }

        setOrders(ordersData.orders || []);
        return;
      }

      const ordersResponse = await fetch("/api/admin/orders", {
        cache: "no-store",
      });

      const ordersData = await ordersResponse.json();

      if (!ordersResponse.ok) {
        throw new Error(ordersData.message || "Unable to load orders.");
      }

      setOrders(ordersData.orders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function completeOrder(orderId: number) {
    const confirmed = window.confirm(
      `Are you sure you want to mark Order #${orderId} as Completed?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(orderId);

      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "Completed" }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order.");
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.id === orderId
            ? { ...order, status: "Completed" }
            : order
        )
      );
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setUpdatingId(null);
    }
  }
  async function handleLogout() {
    try {
      setLoggingOut(true);
      await authClient.signOut();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      router.replace("/");
      router.refresh();
    }
  }
  const pendingCount = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const completedCount = orders.filter(
    (order) => order.status === "Completed"
  ).length;

  const formatPrice = (amount: number | string) =>
    `Rs. ${Number(amount).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  if (loading) {
    return (
      <main className="admin-orders-page">
        <div className="admin-message">Verifying waiter access...</div>
      </main>
    );
  }

  return (
    <main className="admin-orders-page">
      <div className="admin-orders-container">
        <header className="admin-orders-header">
          <div>
            <p className="admin-eyebrow">ZESTIQUE WAITER PANEL</p>
            <h1>Order Management</h1>
            <p className="admin-subtitle">
              View customer orders and update their status.
            </p>
          </div>

                    <div className="header-actions">
            <button
              className="refresh-orders-btn"
              onClick={loadOrders}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh Orders"}
            </button>
            <button
              className="logout-btn"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        <section className="order-stats">
          <div className="order-stat-card">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </div>

          <div className="order-stat-card">
            <span>Pending Orders</span>
            <strong>{pendingCount}</strong>
          </div>

          <div className="order-stat-card">
            <span>Completed Orders</span>
            <strong>{completedCount}</strong>
          </div>
        </section>

        {error ? (
          <div className="admin-message admin-error">
            {error}
            <button onClick={loadOrders}>Try Again</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="admin-message">
            <h2>No Orders Yet</h2>
            <p>Customer orders will appear here.</p>
          </div>
        ) : (
          <section className="orders-list">
            {orders.map((order) => (
              <article className="admin-order-card" key={order.id}>
                <div className="order-card-header">
                  <div>
                    <h2>Order #{order.id}</h2>
                    {order.customer_level && (
                      <div className="level-row">
                        <span className={`level-badge level-${order.customer_level.toLowerCase()}`}>
                          {order.customer_level.toUpperCase()}
                        </span>
                        <span className="level-meta">
                          {order.completed_orders ?? 0} completed order(s)
                        </span>
                        {Number(order.discount_amount || 0) > 0 && (
                          <span className="level-discount">
                            {Number(order.discount_percent)}% loyalty discount applied
                          </span>
                        )}
                      </div>
                    )}
                    <p>
                      {new Date(order.created_at).toLocaleString("en-PK")}
                    </p>
                  </div>

                  <span
                    className={`order-status ${
                      order.status === "Completed"
                        ? "status-completed"
                        : "status-pending"
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="order-details-grid">
                  <div className="order-detail">
                    <span>Customer Name</span>
                    <strong>{order.customer_name || "Not provided"}</strong>
                  </div>

                  <div className="order-detail">
                    <span>Email</span>
                    <strong>{order.customer_email || "Not provided"}</strong>
                  </div>

                  <div className="order-detail">
                    <span>Phone</span>
                    <strong>{order.phone || "Not provided"}</strong>
                  </div>

                  <div className="order-detail address-detail">
                    <span>Delivery Address</span>
                    <strong>
                      {order.delivery_address || "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="order-items-section">
                  <h3>Ordered Items</h3>
                  <div className="order-items-list">
                    {order.items.map((item) => (
                      <div className="order-item-row" key={item.id}>
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <strong>
                          {formatPrice(
                            Number(item.unitPrice) * item.quantity
                          )}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="order-card-footer">
                  <div className="order-total">
                    <span>Order Total</span>
                    <strong>{formatPrice(order.total)}</strong>
                  </div>

                  {order.status === "Pending" && (
                    <button
                      className="complete-order-btn"
                      onClick={() => completeOrder(order.id)}
                      disabled={updatingId === order.id}
                    >
                      {updatingId === order.id
                        ? "Updating..."
                        : "Mark as Completed"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>

      <style jsx>{`
              .header-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          align-items: center;
        }
        .logout-btn {
          border: 1px solid #33251d;
          background: #ffffff;
          color: #33251d;
          padding: 13px 20px;
          cursor: pointer;
          border-radius: 5px;
          font-weight: 600;
        }
        .logout-btn:hover {
          background: #33251d;
          color: #ffffff;
        }
        .admin-orders-page {
          min-height: 100vh;
          background: #f6f3ee;
          padding: 55px 24px;
          color: #29221d;
        }
        .admin-orders-container {
          max-width: 1100px;
          margin: 0 auto;
        }
        .admin-orders-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 35px;
        }
        .admin-eyebrow {
          color: #a47b43;
          font-size: 12px;
          letter-spacing: 3px;
          font-weight: 700;
        }
        .admin-orders-header h1 {
          font-size: 36px;
          margin: 8px 0;
        }
        .admin-subtitle {
                .header-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
        .logout-btn {
          border: 1px solid #33251d;
          background: transparent;
          color: #33251d;
          padding: 13px 20px;
          cursor: pointer;
          border-radius: 5px;
          font-weight: 600;
        }
          color: #777;
          margin: 0;
        }
        .refresh-orders-btn,
        .complete-order-btn {
          border: none;
          background: #33251d;
          color: white;
          padding: 13px 20px;
          cursor: pointer;
          border-radius: 5px;
          font-weight: 600;
        }
        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .order-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
          margin-bottom: 30px;
        }
        .order-stat-card {
          background: white;
          padding: 23px;
          border-radius: 8px;
          box-shadow: 0 3px 15px #00000008;
        }
        .order-stat-card span,
        .order-detail span,
        .order-total span {
          display: block;
          color: #858078;
          font-size: 13px;
          margin-bottom: 8px;
        }
        .order-stat-card strong {
          font-size: 28px;
        }
        .admin-message {
          background: white;
          padding: 45px 20px;
          border-radius: 8px;
          text-align: center;
          color: #777;
        }
        .admin-error {
          color: #a32b2b;
        }
        .admin-error button {
          display: block;
          margin: 15px auto 0;
          padding: 10px 18px;
          cursor: pointer;
        }
        .orders-list {
          display: grid;
          gap: 22px;
        }
        .admin-order-card {
          background: white;
          border-radius: 9px;
          padding: 25px;
          box-shadow: 0 3px 15px #00000008;
        }
        .order-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          border-bottom: 1px solid #eee9e2;
          padding-bottom: 18px;
          margin-bottom: 22px;
        }
        .order-card-header h2 {
          margin: 0 0 7px;
          font-size: 21px;
        }
        .order-card-header p {
          color: #888;
          font-size: 13px;
          margin: 0;
        }
                  .level-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin: 0 0 8px;
        }
        .level-badge {
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        .level-bronze { background: #f3e3d3; color: #8a5428; }
        .level-silver { background: #e8eaec; color: #5b6166; }
        .level-gold { background: #f8ecc9; color: #8a6410; }
        .level-meta { font-size: 12px; color: #888; }
        .level-discount { font-size: 12px; color: #287344; font-weight: 700; }
        .order-status {
          padding: 7px 13px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
        }
        .status-pending {
          background: #fff1d8;
          color: #9b681c;
        }
        .status-completed {
          background: #e1f4e8;
          color: #287344;
        }
        .order-details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 22px;
        }
        .order-detail strong {
          font-size: 14px;
          overflow-wrap: anywhere;
        }
        .order-items-section {
          margin-top: 25px;
          padding-top: 20px;
          border-top: 1px solid #eee9e2;
        }
        .order-items-section h3 {
          font-size: 16px;
          margin: 0 0 15px;
        }
        .order-items-list {
          display: grid;
          gap: 12px;
        }
        .order-item-row {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          font-size: 14px;
        }
        .order-card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-top: 25px;
          padding-top: 20px;
          border-top: 1px solid #eee9e2;
        }
        .order-total strong {
          font-size: 21px;
        }
        @media (max-width: 650px) {
          .admin-orders-page {
            padding: 30px 14px;
          }
          .admin-orders-header {
            align-items: flex-start;
            flex-direction: column;
          }
          .admin-orders-header h1 {
            font-size: 29px;
          }
          .order-stats {
            grid-template-columns: 1fr;
          }
          .order-details-grid {
            grid-template-columns: 1fr;
            gap: 17px;
          }
          .admin-order-card {
            padding: 18px;
          }
          .order-card-footer {
            align-items: flex-start;
            flex-direction: column;
          }
          .complete-order-btn {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}
