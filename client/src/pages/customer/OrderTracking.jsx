import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  BadgeCheck,
  BellRing,
  ChefHat,
  CircleCheck,
  Clock3,
  WifiOff,
} from "lucide-react";
import { API_URL } from "../../utils/config.js";
import EmptyState from "../../components/EmptyState.jsx";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { createSocket } from "../../utils/socket.js";

const STATUSES = [
  { key: "pending", label: "Order placed", hint: "Waiting for the kitchen to confirm", icon: <Clock3 size={18} /> },
  { key: "confirmed", label: "Confirmed", hint: "The kitchen has accepted your order", icon: <CircleCheck size={18} /> },
  { key: "preparing", label: "Preparing", hint: "Your food is being cooked", icon: <ChefHat size={18} /> },
  { key: "ready", label: "Ready", hint: "Your order is ready", icon: <BellRing size={18} /> },
  { key: "served", label: "Served", hint: "Enjoy your meal!", icon: <BadgeCheck size={18} /> },
];

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

function OrderTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paying, setPaying] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/${id}`);
      setOrder(res.data.data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 30000);
    return () => clearInterval(interval);
  }, [fetchOrder]);

  useEffect(() => {
    const socket = createSocket();
    socket.on("connect", () => {
      socket.emit("order:join", id);
      fetchOrder();
    });
    socket.on("order:updated", fetchOrder);
    return () => socket.disconnect();
  }, [id, fetchOrder]);

  const payNow = async () => {
    setPaying(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error("Could not load the payment window. Check your internet.");
        return;
      }
      const res = await axios.post(`${API_URL}/payments/create`, {
        orderId: order._id,
      });
      const { razorpayOrderId, amount, currency, key } = res.data.data;

      const rzp = new window.Razorpay({
        key,
        amount,
        currency,
        name: "QR Food Ordering",
        description: `Order #${order._id.slice(-6)}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            await axios.post(`${API_URL}/payments/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: order._id,
            });
            toast.success("Payment successful");
            await fetchOrder();
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        },
        prefill: { name: order.customerName || "" },
        theme: { color: "#0f172a" },
      });
      rzp.on("payment.failed", (resp) => {
        toast.error(resp.error?.description || "Payment failed");
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  if (!order && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-muted">
        Loading your order...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-bg p-4 pt-16">
        <EmptyState
          icon={<WifiOff size={28} />}
          title="We couldn't load this order"
          message={error}
          actionLabel="Try again"
          onAction={fetchOrder}
        />
      </div>
    );
  }

  const currentIndex = STATUSES.findIndex((s) => s.key === order.status);
  const isPaid = order.paymentStatus === "paid";
  const cancelled = order.status === "cancelled";

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <div className="mx-auto w-full max-w-md px-4 pb-10 pt-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">
          Table {order.tableNumber}
        </p>
        <h1 className="text-2xl font-extrabold">Order #{order._id.slice(-6)}</h1>

        {cancelled ? (
          <div className="mt-6 rounded-card bg-card p-5 text-center ring-1 ring-line">
            <p className="font-bold text-bad">This order was cancelled</p>
            <p className="mt-1 text-sm text-muted">Please speak to the staff.</p>
          </div>
        ) : (
          <ol className="mt-6">
            {STATUSES.map((s, i) => {
              const reached = i <= currentIndex;
              const current = i === currentIndex;
              return (
                <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < STATUSES.length - 1 && (
                    <span
                      className={`absolute bottom-0 left-[19px] top-10 w-0.5 ${
                        i < currentIndex ? "bg-brand" : "bg-line"
                      }`}
                    />
                  )}
                  <span
                    className={`z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      reached
                        ? "bg-brand text-white"
                        : "bg-card text-muted ring-1 ring-line"
                    }`}
                  >
                    {s.icon}
                  </span>
                  <div className="pt-2">
                    <p className={`font-semibold ${reached ? "text-ink" : "text-muted"}`}>
                      {s.label}
                    </p>
                    {current && <p className="text-sm text-muted">{s.hint}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-8 rounded-card bg-card p-5 shadow-sm ring-1 ring-line">
          <ul className="space-y-2 text-sm">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  {item.menuItemId?.name || item.name} × {item.quantity}
                </span>
                <span className="font-semibold">
                  ₹{Number(item.price) * item.quantity}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <span className="font-bold">Total</span>
            <span className="text-xl font-extrabold">₹{order.totalAmount}</span>
          </div>
          <div className="mt-3">
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                isPaid ? "bg-ok/10 text-ok" : "bg-warn/20 text-ink"
              }`}
            >
              {isPaid ? "Paid" : "Payment pending"}
            </span>
          </div>

          {!isPaid && !cancelled && (
            <button
              onClick={payNow}
              disabled={paying}
              className="mt-4 w-full rounded-full bg-brand py-4 font-bold text-white disabled:opacity-60"
            >
              {paying ? "Please wait..." : `Pay now • ₹${order.totalAmount}`}
            </button>
          )}
        </div>

        <button
          onClick={() =>
            navigate(`/menu?token=${localStorage.getItem("qrToken") || ""}`)
          }
          className="mt-4 w-full rounded-full bg-card py-3 text-sm font-semibold ring-1 ring-line"
        >
          Back to menu
        </button>
      </div>
    </div>
  );
}

export default OrderTracking;