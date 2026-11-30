import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import api from "../../utils/api.js";
import TablesTab from "./TableTab.jsx";
import CategoriesTab from "./CategoriesTab.jsx";
import MenuItemsTab from "./MenuItemsTab.jsx";
import OrdersTab from "./OrdersTab.jsx";
import CreateRestaurant from "./CreateAdminRestaurant.jsx";
import StaffTab from "./StaffTab.jsx";

const TABS = [
  { key: "orders", label: "Orders" },
  { key: "menu", label: "Menu Items" },
  { key: "categories", label: "Categories" },
  { key: "tables", label: "Tables & QR" },
  { key: "staff", label: "Staff" },
];

function Dashboard() {
  const [activeTab, setActiveTab] = useState("orders");
  const [restaurantName, setRestaurantName] = useState("");
  const [noRestaurant, setNoRestaurant] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/restaurants/me")
      .then((res) => setRestaurantName(res.data.data.name))
      .catch((err) => {
        if (err.response?.status === 404) setNoRestaurant(true);
      });
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">
              Admin
            </p>
            <h1 className="truncate text-lg font-extrabold">
              {restaurantName || "Dashboard"}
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
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
                activeTab === tab.key
                  ? "bg-brand text-white ring-brand"
                  : "bg-card text-ink ring-line"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        {noRestaurant ? (
          <CreateRestaurant
            onCreated={(r) => {
              setRestaurantName(r.name);
              setNoRestaurant(false);
            }}
          />
        ) : (
          <>
            {activeTab === "orders" && <OrdersTab />}
            {activeTab === "menu" && <MenuItemsTab />}
            {activeTab === "categories" && <CategoriesTab />}
            {activeTab === "tables" && <TablesTab />}
            {activeTab === "staff" && <StaffTab />}
          </>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
