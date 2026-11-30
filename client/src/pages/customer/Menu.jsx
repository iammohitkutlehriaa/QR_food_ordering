import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  Hash,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { API_URL } from "../../utils/config.js";
import EmptyState from "../../components/EmptyState.jsx";
import VegMark from "../../components/VegMark.jsx";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const readCart = () => {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
};

function Menu() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const qrToken = searchParams.get("token");

  const [tableData, setTableData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectCategory, setSelectCategory] = useState("all");
  const [menuItems, setMenuItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [cartItems, setCartItems] = useState(readCart);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchTable = async () => {
      if (!qrToken) {
        setError("Missing table token");
        setLoading(false);
        return;
      }
      try {
        const tableRes = await axios.get(`${API_URL}/tables/verify/${qrToken}`);
        const data = tableRes.data.data;
        setTableData(data);
        localStorage.setItem("tableId", data.table._id);
        localStorage.setItem("qrToken", qrToken);

        const catRes = await axios.get(
          `${API_URL}/categories/public/${data.restaurant._id}`,
        );
        setCategories(catRes.data.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchTable();
  }, [qrToken]);

  const restaurantId = tableData?.restaurant?._id;

  useEffect(() => {
    if (!restaurantId) return;
    const fetchItems = async () => {
      setItemsLoading(true);
      try {
        const query =
          selectCategory === "all" ? "" : `?categoryId=${selectCategory}`;
        const res = await axios.get(
          `${API_URL}/menu-items/public/${restaurantId}${query}`,
        );
        setMenuItems(res.data.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setItemsLoading(false);
      }
    };
    fetchItems();
  }, [restaurantId, selectCategory, toast]);

  const addToCart = (item) => {
    const existing = cartItems.find((c) => c._id === item._id);
    if (existing && existing.quantity >= 20) {
      toast.info("Maximum 20 of one dish per order");
      return;
    }
    const next = existing
      ? cartItems.map((c) =>
          c._id === item._id ? { ...c, quantity: c.quantity + 1 } : c,
        )
      : [...cartItems, { ...item, quantity: 1 }];
    setCartItems(next);
    localStorage.setItem("cart", JSON.stringify(next));
  };

  const cartCount = cartItems.reduce((t, i) => t + i.quantity, 0);
  const cartTotal = cartItems.reduce(
    (t, i) => t + Number(i.price) * i.quantity,
    0,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        (i.description || "").toLowerCase().includes(q),
    );
  }, [menuItems, search]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-muted">
        Loading menu...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg p-4 pt-16">
        <EmptyState
          icon={<QrCode size={28} />}
          title="We couldn't open this table"
          message="Scan the QR code on your table again, or ask the staff for help."
          actionLabel="Go home"
          onAction={() => navigate("/")}   
        />
      </div>
    );
  }

  const chips = [{ _id: "all", name: "All" }, ...categories];

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <div className="mx-auto w-full max-w-md px-4 pb-28 pt-6">
        <header className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold">
              {tableData.restaurant.name}
            </h1>
            <p className="text-sm text-muted">Welcome to your table</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-full bg-accent/10 px-3 py-2 text-sm font-bold text-accent">
            <Hash size={14} />
            Table {tableData.table.tableNumber}
          </div>
        </header>

        <div className="relative mt-5">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes..."
            className="w-full rounded-full bg-card py-3 pl-11 pr-4 text-sm shadow-sm outline-none ring-1 ring-line focus:ring-brand"
          />
        </div>

        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {chips.map((cat) => {
            const active = selectCategory === cat._id;
            return (
              <button
                key={cat._id}
                onClick={() => setSelectCategory(cat._id)}
                className={`shrink-0 rounded-full px-5 py-2 text-sm font-semibold ring-1 ${
                  active
                    ? "bg-brand text-white ring-brand"
                    : "bg-card text-ink ring-line"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-3">
          {itemsLoading && menuItems.length === 0 ? (
            <p className="py-10 text-center text-muted">Loading dishes...</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed size={28} />}
              title="No dishes found"
              message={
                search
                  ? "Try a different search."
                  : "Nothing is available in this category right now."
              }
            />
          ) : (
            filtered.map((item) => (
              <div
                key={item._id}
                className="flex gap-4 rounded-card bg-card p-3 shadow-sm ring-1 ring-line"
              >
                <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-bg">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted">
                      <UtensilsCrossed size={28} />
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center gap-2">
                    <VegMark isVeg={item.isVeg} />
                    <h3 className="truncate font-bold">{item.name}</h3>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">
                    {item.description || "Freshly made for you"}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="text-lg font-extrabold">₹{item.price}</span>
                    <button
                      onClick={() => addToCart(item)}
                      aria-label={`Add ${item.name} to cart`}
                      className="flex items-center gap-1 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white active:scale-95"
                    >
                      <Plus size={16} />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-20 px-4">
          <button
            onClick={() => navigate("/cart")}
            className="mx-auto flex w-full max-w-md items-center justify-between rounded-full bg-brand px-5 py-4 text-white shadow-2xl"
          >
            <span className="flex items-center gap-3 font-semibold">
              <span className="relative">
                <ShoppingBag size={22} />
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold">
                  {cartCount}
                </span>
              </span>
              View cart
            </span>
            <span className="font-bold">₹{cartTotal}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default Menu;