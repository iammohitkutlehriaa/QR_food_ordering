import { useState } from "react";
import { Link,Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft } from "lucide-react";
import { API_URL } from "../../utils/config.js";
import { getErrorMessage } from "../../utils/errors.js";


function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError("Enter your name, email and a password of at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_URL}/auth/register`, {
        name: name.trim(),
        email: email.trim(),
        password,
      });
      const res = await axios.post(`${API_URL}/auth/login`, {
        email: email.trim(),
        password,
      });
      const { token, role } = res.data.data;
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
      navigate("/admin", { replace: true });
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
          onSubmit={handleRegister}
          className="space-y-4 rounded-card bg-card p-6 shadow-sm ring-1 ring-line"
        >
          <div>
            <h1 className="text-2xl font-extrabold">Create your account</h1>
            <p className="text-sm text-muted">For restaurant owners</p>
          </div>

          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-2xl bg-bg px-4 py-3 text-sm outline-none ring-1 ring-line focus:ring-brand"
          />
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
            autoComplete="new-password"
            placeholder="Password (min 6 characters)"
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
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="text-center text-sm text-muted">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-ink underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Register;