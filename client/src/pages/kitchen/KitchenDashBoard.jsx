import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChefHat, LogOut } from "lucide-react";
import api from "../../utils/api.js";
import EmptyState from "../../components/EmptyState.jsx";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { createSocket } from "../../utils/socket.js";

const NEXT_STATUS = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "served",
};

const BADGE = {
  pending: "bg-warn/25 text-ink",
  confirmed: "bg-brand/10 text-brand",
  preparing: "bg-accent/15 text-accent",
  ready: "bg-ok/15 text-ok",
};

function KitchenDashBoard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get("/orders/kitchen");
      setOrders(res.data.data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);

    const socket = createSocket(localStorage.getItem("token"));
    socket.on("connect", fetchOrders);
    socket.on("order:new", fetchOrders);
    socket.on("order:updated", fetchOrders);

    return () => {
      clearInterval(interval);
      socket.disconnect();
    };
  }, [fetchOrders]);

  const advance = async (order) => {
    setUpdatingId(order._id);
    try {
      await api.put(`/orders/${order._id}`, { status: NEXT_STATUS[order.status] });
      await fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
      fetchOrders();
    } finally {
      setUpdatingId(null);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">
              Kitchen
            </p>
            <h1 className="text-lg font-extrabold">
              {orders.length} active order{orders.length === 1 ? "" : "s"}
            </h1>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-line"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        {loading ? (
          <p className="py-10 text-center text-muted">Loading orders...</p>
        ) : error && orders.length === 0 ? (
          <EmptyState
            icon={<ChefHat size={28} />}
            title="We couldn't load the orders"
            message={error}
            actionLabel="Try again"
            onAction={fetchOrders}
          />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<ChefHat size={28} />}
            title="No active orders"
            message="New orders will appear here automatically."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => {
              const next = NEXT_STATUS[order.status];
              const isPaid = order.paymentStatus === "paid";
              return (
                <div
                  key={order._id}
                  className="flex flex-col rounded-card bg-card p-5 shadow-sm ring-1 ring-line"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold">
                        Table {order.tableNumber}
                      </h2>
                      <p className="text-sm text-muted">
                        {order.customerName || "Guest"} •{" "}
                        {new Date(order.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${BADGE[order.status] || "bg-bg text-muted"}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <ul className="mt-4 flex-1 space-y-2 border-t border-line pt-4 text-sm">
                    {order.items.map((item, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="w-7 shrink-0 font-extrabold">
                          {item.quantity}×
                        </span>
                        <span>{item.menuItemId?.name || item.name}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex items-center justify-between">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        isPaid ? "bg-ok/10 text-ok" : "bg-warn/25 text-ink"
                      }`}
                    >
                      {isPaid ? "Paid" : "Unpaid"}
                    </span>
                    <span className="font-bold">₹{order.totalAmount}</span>
                  </div>

                  {next && (
                    <button
                      onClick={() => advance(order)}
                      disabled={updatingId === order._id}
                      className={`mt-4 w-full rounded-full py-3 font-semibold text-white disabled:opacity-60 ${
                        order.status === "ready" ? "bg-ok" : "bg-brand"
                      }`}
                    >
                      {updatingId === order._id ? "Updating..." : `Mark as ${next}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default KitchenDashBoard;