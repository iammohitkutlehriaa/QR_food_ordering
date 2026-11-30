import { useState } from "react";
import axios from "axios";
import { ArrowLeft } from "lucide-react";
import { API_URL } from "../../utils/config.js";
import { getErrorMessage } from "../../utils/errors.js";
import { Link, Navigate, useNavigate } from "react-router-dom";

function Login() {
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Email and password are required");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/auth/login`, {
        email: email.trim(),
        password,
      });
      const { token, role } = res.data.data;
      if (role !== "admin" && role !== "kitchen") {
        setError("This account cannot access the staff area");
        return;
      }
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
      navigate(role === "kitchen" ? "/kitchen" : "/admin", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };
const savedRole = localStorage.getItem("role");
if (localStorage.getItem("token") && (savedRole === "admin" || savedRole === "kitchen")) {
  return <Navigate to={savedRole === "kitchen" ? "/kitchen" : "/admin"} replace />;
}

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4 font-sans text-ink">
      <div className="w-full max-w-sm">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-muted"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <form
          onSubmit={handleLogin}
          className="space-y-4 rounded-card bg-card p-6 shadow-sm ring-1 ring-line"
        >
          <div>
            <h1 className="text-2xl font-extrabold">Staff login</h1>
            <p className="text-sm text-muted">
              For restaurant admins and kitchen staff
            </p>
          </div>

          <input
            type="email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl bg-bg px-4 py-3 text-sm outline-none ring-1 ring-line focus:ring-brand"
          />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl bg-bg px-4 py-3 text-sm outline-none ring-1 ring-line focus:ring-brand"
          />

          {error && <p className="text-sm font-medium text-bad">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-brand py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>

          <p className="text-center text-sm text-muted">
            New restaurant?{" "}
            <Link to="/register" className="font-semibold text-ink underline">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
