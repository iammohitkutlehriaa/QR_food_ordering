import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { API_URL } from "../../utils/config.js";
import EmptyState from "../../components/EmptyState.jsx";
import VegMark from "../../components/VegMark.jsx";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const makeKey = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

const readCart = () => {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
};

function Cart() {
  const navigate = useNavigate();
  const toast = useToast();
  const tableId = localStorage.getItem("tableId");
  const qrToken = localStorage.getItem("qrToken") || "";

  const [cartItems, setCartItems] = useState(readCart);
  const [customerName, setCustomerName] = useState("");
  const [isPlacing, setIsPlacing] = useState(false);
  const keyRef = useRef(makeKey());

  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  const backToMenu = () => navigate(`/menu?token=${qrToken}`);

  const updateQuantity = (id, change) => {
    keyRef.current = makeKey();
    const next = cartItems
      .map((item) =>
        item._id === id
          ? { ...item, quantity: Math.min(item.quantity + change, 20) }
          : item,
      )
      .filter((item) => item.quantity > 0);
    setCartItems(next);
    localStorage.setItem("cart", JSON.stringify(next));
  };

  const placeOrder = async () => {
    if (isPlacing) return;
    if (!customerName.trim()) {
      toast.error("Please enter your name");
      return;
    }
    setIsPlacing(true);
    try {
      const items = cartItems.map((item) => ({
        menuItemId: item._id,
        quantity: item.quantity,
      }));
      const res = await axios.post(`${API_URL}/orders`, {
        tableId,
        customerName: customerName.trim(),
        items,
        idempotencyKey: keyRef.current,
      });
      localStorage.removeItem("cart");
      localStorage.setItem("lastOrderId", res.data.data._id);
      navigate(`/order/${res.data.data._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsPlacing(false);
    }
  };

  if (!tableId) {
    return (
      <div className="min-h-screen bg-bg p-4 pt-16">
        <EmptyState
          icon={<QrCode size={28} />}
          title="Scan your table's QR code"
          message="Open the menu from the QR code on your table to start an order."
        />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-bg p-4 pt-16">
        <EmptyState
          icon={<ShoppingBag size={28} />}
          title="Nothing here yet"
          message="Add a few dishes from the menu to get started."
          actionLabel="Browse menu"
          onAction={backToMenu}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <div className="mx-auto w-full max-w-md px-4 pb-80 pt-6">
        <header className="flex items-center gap-3">
          <button
            onClick={backToMenu}
            aria-label="Back to menu"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-card shadow-sm ring-1 ring-line"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="flex-1 pr-11 text-center text-lg font-extrabold">
            Your Cart
          </h1>
        </header>

        <div className="mt-6 space-y-3">
          {cartItems.map((item) => (
            <div
              key={item._id}
              className="flex items-center gap-3 rounded-card bg-card p-3 shadow-sm ring-1 ring-line"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-bg">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted">
                    <UtensilsCrossed size={22} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <VegMark isVeg={item.isVeg} />
                  <h3 className="truncate font-bold">{item.name}</h3>
                </div>
                <p className="text-sm text-muted">₹{item.price}</p>
                <div className="mt-2 inline-flex items-center gap-3 rounded-full bg-bg p-1">
                  <button
                    onClick={() => updateQuantity(item._id, -1)}
                    aria-label={`Decrease ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-4 text-center text-sm font-bold">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item._id, 1)}
                    disabled={item.quantity >= 20}
                    aria-label={`Increase ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm disabled:opacity-40"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <p className="self-start pt-1 font-extrabold">
                ₹{Number(item.price) * item.quantity}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20">
        <div className="mx-auto w-full max-w-md rounded-t-[28px] bg-card p-5 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Your name"
            maxLength={40}
            className="w-full rounded-2xl bg-bg px-4 py-3 text-sm outline-none ring-1 ring-line focus:ring-brand"
          />
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="font-semibold text-ink">₹{subtotal}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold">Total</span>
              <span className="text-xl font-extrabold">₹{subtotal}</span>
            </div>
          </div>
          <button
            onClick={placeOrder}
            disabled={isPlacing}
            className="mt-4 w-full rounded-full bg-brand py-4 font-bold text-white disabled:opacity-60"
          >
            {isPlacing ? "Placing order..." : `Place order • ₹${subtotal}`}
          </button>
          <p className="mt-2 text-center text-xs text-muted">
            You can pay online after placing your order.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Cart;