import { useState } from "react";
import api from "../../utils/api.js";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";

function CreateRestaurant({ onCreated }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Enter your restaurant name");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post("/restaurants", { name: name.trim() });
      toast.success("Restaurant created");
      onCreated(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-md space-y-4 rounded-card bg-card p-6 shadow-sm ring-1 ring-line"
    >
      <div>
        <h2 className="text-xl font-extrabold">Set up your restaurant</h2>
        <p className="text-sm text-muted">
          Start with a name. Then add tables, categories and dishes from the tabs above.
        </p>
      </div>
      <input
        type="text"
        placeholder="Restaurant name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full rounded-2xl bg-bg px-4 py-3 text-sm outline-none ring-1 ring-line focus:ring-brand"
      />
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-brand py-3 font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Creating..." : "Create restaurant"}
      </button>
    </form>
  );
}

export default CreateRestaurant;