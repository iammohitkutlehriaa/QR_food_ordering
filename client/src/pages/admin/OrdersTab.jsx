import { useCallback, useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import api from "../../utils/api.js";
import EmptyState from "../../components/EmptyState.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { createSocket } from "../../utils/socket.js";
import { cardCls, ghostBtn } from "../../utils/ui.js";

const FILTERS = ["all", "pending", "confirmed", "preparing", "ready", "served"];

const BADGE = {
  pending: "bg-warn/25 text-ink",
  confirmed: "bg-brand/10 text-brand",
  preparing: "bg-accent/15 text-accent",
  ready: "bg-ok/15 text-ok",
  served: "bg-bg text-muted ring-1 ring-line",
  cancelled: "bg-bad/10 text-bad",
};

function OrdersTab() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      const statusQuery = statusFilter === "all" ? "" : `&status=${statusFilter}`;
      const res = await api.get(`/orders?page=${page}&limit=9${statusQuery}`);
      const data = res.data.data;
      const list = Array.isArray(data) ? data : data.orders || [];
      setOrders(list);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total ?? list.length);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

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

  const changeFilter = (f) => {
    setStatusFilter(f);
    setPage(1);
    setLoading(true);
  };

  if (error && orders.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardList size={28} />}
        title="We couldn't load the orders"
        message={error}
        actionLabel="Try again"
        onAction={fetchOrders}
      />
    );
  }

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-3">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => changeFilter(f)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold capitalize ring-1 ${
              statusFilter === f
                ? "bg-brand text-white ring-brand"
                : "bg-card text-ink ring-line"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <p className="mb-4 text-sm text-muted">
        {total} order{total === 1 ? "" : "s"} • updates live
      </p>

      {loading ? (
        <p className="text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={28} />}
          title="No orders found"
          message="New orders will appear here as customers place them."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => {
            const isPaid = order.paymentStatus === "paid";
            return (
              <div key={order._id} className={cardCls}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold">#{order._id.slice(-6)}</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${BADGE[order.status] || "bg-bg text-muted"}`}
                  >
                    {order.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  Table {order.tableNumber} • {order.customerName || "Guest"}
                </p>
                <p className="text-xs text-muted">
                  {new Date(order.createdAt).toLocaleString([], {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>

                <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="w-7 shrink-0 font-bold">{item.quantity}×</span>
                      <span>{item.menuItemId?.name || item.name || "Item"}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-center justify-between">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      isPaid ? "bg-ok/10 text-ok" : "bg-warn/25 text-ink"
                    }`}
                  >
                    {isPaid ? "Paid" : "Unpaid"}
                  </span>
                  <span className="font-extrabold">₹{order.totalAmount}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 flex items-center justify-center gap-4">
        <button
          onClick={() => setPage((p) => p - 1)}
          disabled={page <= 1}
          className={ghostBtn}
        >
          Prev
        </button>
        <span className="text-sm text-muted">
          Page {page} of {totalPages}
        </span>
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={page >= totalPages}
          className={ghostBtn}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default OrdersTab;