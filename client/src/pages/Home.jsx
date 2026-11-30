import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  ChefHat,
  CreditCard,
  LayoutDashboard,
  QrCode,
  UtensilsCrossed,
} from "lucide-react";
import { API_URL } from "../utils/config.js";
import { DEMO_ENABLED } from "../utils/demo.js";
import { useToast } from "../components/ToastProvider.jsx";
import { getErrorMessage } from "../utils/errors.js";

const GITHUB_URL = "https://github.com/YOUR-USERNAME/YOUR-REPO";

const STEPS = [
  { icon: <QrCode size={20} />, title: "Scan", text: "Scan the QR code on your table" },
  { icon: <UtensilsCrossed size={20} />, title: "Order", text: "Pick your dishes and place the order" },
  { icon: <ChefHat size={20} />, title: "Track", text: "Watch it move from the kitchen to your table" },
  { icon: <CreditCard size={20} />, title: "Pay", text: "Pay online whenever you are ready" },
];

const DEMO_CARDS = [
  {
    role: "customer",
    icon: <UtensilsCrossed size={20} />,
    title: "As a customer",
    text: "Open a demo table's menu, order and pay",
  },
  {
    role: "admin",
    icon: <LayoutDashboard size={20} />,
    title: "As the owner",
    text: "Manage menu, tables, QR codes and orders",
  },
  {
    role: "kitchen",
    icon: <ChefHat size={20} />,
    title: "As the kitchen",
    text: "Live order board that updates in real time",
  },
];

function Home() {
  const navigate = useNavigate();
  const toast = useToast();
  const [demoLoading, setDemoLoading] = useState("");

  const qrToken = localStorage.getItem("qrToken");
  const lastOrderId = localStorage.getItem("lastOrderId");
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const staffPath =
    token && role === "kitchen" ? "/kitchen" : token && role === "admin" ? "/admin" : null;
  const staffLabel = role === "kitchen" ? "Open kitchen board" : "Open dashboard";

  const startDemo = async (demoRole) => {
    setDemoLoading(demoRole);
    try {
      const res = await axios.post(`${API_URL}/auth/demo`, { role: demoRole });
      const data = res.data.data;
      if (demoRole === "customer") {
        localStorage.removeItem("cart");
        navigate(`/menu?token=${data.qrToken}`);
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      navigate(data.role === "kitchen" ? "/kitchen" : "/admin");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDemoLoading("");
    }
  };

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <Link to="/" className="flex items-center gap-2 font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white">
            <QrCode size={18} />
          </span>
          QR Food Ordering
        </Link>
        {staffPath ? (
          <Link
            to={staffPath}
            className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white"
          >
            {staffLabel}
          </Link>
        ) : (
          <Link
            to="/login"
            className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-line"
          >
            Staff login
          </Link>
        )}
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-12">
        <section className="grid gap-8 pt-6 md:grid-cols-2 md:items-center md:pt-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Contactless dining
            </p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight md:text-5xl">
              Scan. Order. Enjoy.
            </h1>
            <p className="mt-3 text-muted">
              Order from your table without waiting for a waiter, and follow
              your food live until it arrives.
            </p>

            <div className="mt-6 rounded-card bg-card p-5 shadow-sm ring-1 ring-line">
              <p className="font-bold">At a restaurant?</p>
              <p className="mt-1 text-sm text-muted">
                Open your phone camera and scan the QR code on your table. The
                menu opens by itself.
              </p>
              {qrToken && (
                <button
                  onClick={() => navigate(`/menu?token=${qrToken}`)}
                  className="mt-4 w-full rounded-full bg-brand py-3 font-semibold text-white"
                >
                  Continue to your table&apos;s menu
                </button>
              )}
              {lastOrderId && (
                <button
                  onClick={() => navigate(`/order/${lastOrderId}`)}
                  className="mt-2 w-full rounded-full py-3 font-semibold ring-1 ring-line"
                >
                  Track your last order
                </button>
              )}
            </div>
          </div>

          <div className="rounded-card bg-card p-6 shadow-sm ring-1 ring-line">
            <h2 className="font-bold">How it works</h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-bg ring-1 ring-line">
                    {step.icon}
                  </span>
                  <div>
                    <p className="font-semibold">
                      {i + 1}. {step.title}
                    </p>
                    <p className="text-sm text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {DEMO_ENABLED && (
          <section className="mt-12">
            <h2 className="text-2xl font-extrabold">Try the live demo</h2>
            <p className="mt-1 text-sm text-muted">
              Explore a demo restaurant (Lumen Cafe) from every side. Payments
              run in Razorpay test mode, so no real money is charged. The first
              click can take up to a minute while the free server wakes up.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {DEMO_CARDS.map((card) => (
                <button
                  key={card.role}
                  onClick={() => startDemo(card.role)}
                  disabled={demoLoading !== ""}
                  className="group flex flex-col rounded-card bg-card p-5 text-left shadow-sm ring-1 ring-line disabled:opacity-60"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg ring-1 ring-line">
                    {card.icon}
                  </span>
                  <p className="mt-3 font-bold">{card.title}</p>
                  <p className="mt-1 flex-1 text-sm text-muted">{card.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                    {demoLoading === card.role ? "Opening..." : "Open"}
                    <ArrowRight size={16} className="transition group-hover:translate-x-1" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12 rounded-card bg-card p-6 shadow-sm ring-1 ring-line">
          <h2 className="text-xl font-extrabold">For restaurants</h2>
          <div className="mt-3 grid gap-4 text-sm text-muted md:grid-cols-2">
            <p>
              <span className="font-semibold text-ink">Owners</span> manage the
              menu, tables, QR codes and orders from one dashboard.
            </p>
            <p>
              <span className="font-semibold text-ink">Kitchen staff</span> get a
              live order board and log in with the account their owner creates.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {staffPath ? (
              <Link
                to={staffPath}
                className="rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white"
              >
                {staffLabel}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full px-5 py-3 text-sm font-semibold ring-1 ring-line"
                >
                  Create an owner account
                </Link>
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Built with React, Node.js, MongoDB, Socket.io and Razorpay (test mode).</p>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-ink underline"
          >
            Source code
          </a>
        </div>
      </footer>
    </div>
  );
}

export default Home;