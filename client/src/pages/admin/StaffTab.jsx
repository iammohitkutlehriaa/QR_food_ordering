import { useCallback, useEffect, useState } from "react";
import { Users } from "lucide-react";
import api from "../../utils/api.js";
import EmptyState from "../../components/EmptyState.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import {
  cardCls,
  dangerBtn,
  ghostBtn,
  inputCls,
  labelCls,
  primaryBtn,
} from "../../utils/ui.js";

function StaffTab() {
  const toast = useToast();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const fetchStaff = useCallback(async () => {
    try {
      const res = await api.get("/auth/kitchen");
      setStaff(res.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const createStaff = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error("Enter a name, an email and a password of at least 6 characters");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/kitchen", {
        name: name.trim(),
        email: email.trim(),
        password,
      });
      toast.success("Kitchen account created");
      setName("");
      setEmail("");
      setPassword("");
      setShowForm(false);
      await fetchStaff();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (user) => {
    try {
      await api.patch(`/auth/kitchen/${user._id}`, { isActive: !user.isActive });
      fetchStaff();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Delete the account for ${user.name}?`)) return;
    try {
      await api.delete(`/auth/kitchen/${user._id}`);
      toast.success("Account deleted");
      fetchStaff();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <p className="text-muted">Loading staff...</p>;
  if (error && staff.length === 0) {
    return (
      <EmptyState
        icon={<Users size={28} />}
        title="We couldn't load your staff"
        message={error}
        actionLabel="Try again"
        onAction={fetchStaff}
      />
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setShowForm((s) => !s)}
        className={`${primaryBtn} mb-4 lg:hidden`}
      >
        {showForm ? "Close form" : "Add kitchen staff"}
      </button>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
        <form
          onSubmit={createStaff}
          className={`${cardCls} space-y-3 lg:sticky lg:top-40 ${
            showForm ? "block" : "hidden"
          } lg:block`}
        >
          <div>
            <h2 className="text-lg font-extrabold">Add kitchen staff</h2>
            <p className="text-sm text-muted">
              They sign in at{" "}
              <span className="break-all font-semibold">
                {window.location.origin}/login
              </span>{" "}
              and see only this restaurant&apos;s live orders.
            </p>
          </div>
          <div>
            <label className={labelCls}>Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Password</label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </div>
          <button type="submit" disabled={busy} className={primaryBtn}>
            {busy ? "Please wait..." : "Create account"}
          </button>
        </form>

        {staff.length === 0 ? (
          <EmptyState
            icon={<Users size={28} />}
            title="No kitchen accounts yet"
            message="Create one so your kitchen can see and update orders."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {staff.map((user) => (
              <div key={user._id} className={cardCls}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-bold">{user.name}</h3>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      user.isActive
                        ? "bg-ok/10 text-ok"
                        : "bg-bg text-muted ring-1 ring-line"
                    }`}
                  >
                    {user.isActive ? "Active" : "Deactivated"}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm text-muted">{user.email}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button onClick={() => toggleActive(user)} className={ghostBtn}>
                    {user.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button onClick={() => remove(user)} className={dangerBtn}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StaffTab;