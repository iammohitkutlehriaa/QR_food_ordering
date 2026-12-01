import { useCallback, useEffect, useMemo, useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import api from "../../utils/api.js";
import EmptyState from "../../components/EmptyState.jsx";
import VegMark from "../../components/VegMark.jsx";
import { useToast } from "../../components/ToastProvider.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import {
  cardCls,
  dangerBtn,
  fileCls,
  ghostBtn,
  inputCls,
  labelCls,
  primaryBtn,
} from "../../utils/ui.js";

function MenuItemsTab() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [isVeg, setIsVeg] = useState(true);
  const [image, setImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [fileKey, setFileKey] = useState(0);

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  const fetchAll = useCallback(async () => {
    try {
      const [itemsRes, catRes] = await Promise.all([
        api.get("/menu-items?limit=100"),
        api.get("/categories"),
      ]);
      setItems(itemsRes.data.data || []);
      setCategories(catRes.data.data || []);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const resetForm = () => {
    setName("");
    setPrice("");
    setCategoryId("");
    setDescription("");
    setIsVeg(true);
    setImage(null);
    setEditingId(null);
    setFileKey((k) => k + 1);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || price === "" || !categoryId) {
      toast.error("Name, price and category are required");
      return;
    }
    if (Number.isNaN(Number(price)) || Number(price) < 0) {
      toast.error("Enter a valid price");
      return;
    }
    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("price", price);
    formData.append("description", description);
    formData.append("isVeg", String(isVeg));
    if (!editingId) formData.append("categoryId", categoryId);
    if (image) formData.append("image", image);

    setBusy(true);
    try {
      if (editingId) {
        await api.put(`/menu-items/${editingId}`, formData);
        toast.success("Dish updated");
      } else {
        await api.post("/menu-items", formData);
        toast.success("Dish added");
      }
      resetForm();
      await fetchAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setName(item.name);
    setPrice(String(item.price));
    setCategoryId(item.categoryId?._id || "");
    setDescription(item.description || "");
    setIsVeg(item.isVeg);
    setImage(null);
    setFileKey((k) => k + 1);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleAvailable = async (item) => {
    try {
      await api.put(`/menu-items/${item._id}`, {
        isAvailable: String(!item.isAvailable),
      });
      fetchAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.delete(`/menu-items/${item._id}`);
      toast.success("Dish deleted");
      fetchAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const inCategory = catFilter === "all" || item.categoryId?._id === catFilter;
      const matches = !q || item.name.toLowerCase().includes(q);
      return inCategory && matches;
    });
  }, [items, search, catFilter]);

  if (loading) return <p className="text-muted">Loading dishes...</p>;
  if (error && items.length === 0) {
    return (
      <EmptyState
        icon={<UtensilsCrossed size={28} />}
        title="We couldn't load the menu"
        message={error}
        actionLabel="Try again"
        onAction={fetchAll}
      />
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => (showForm ? resetForm() : setShowForm(true))}
        className={`${primaryBtn} mb-4 lg:hidden`}
      >
        {showForm ? "Close form" : "Add dish"}
      </button>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
        <form
          onSubmit={handleSubmit}
          className={`${cardCls} space-y-3 lg:sticky lg:top-40 ${
            showForm ? "block" : "hidden"
          } lg:block`}
        >
          <h2 className="text-lg font-extrabold">
            {editingId ? "Edit dish" : "Add dish"}
          </h2>

          {categories.length === 0 && (
            <p className="rounded-2xl bg-warn/20 px-3 py-2 text-sm">
              Create a category first (Categories tab).
            </p>
          )}

          <div>
            <label className={labelCls}>Name</label>
            <input
              type="text"
              placeholder="Dish name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Price (₹)</label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={!!editingId}
                className={`${inputCls} disabled:opacity-60`}
              >
                <option value="">Select</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {editingId && (
            <p className="text-xs text-muted">
              A dish&apos;s category can&apos;t be changed after it is created.
            </p>
          )}
          <div>
            <label className={labelCls}>Description</label>
            <input
              type="text"
              placeholder="Optional"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputCls}
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={isVeg}
              onChange={(e) => setIsVeg(e.target.checked)}
            />
            Vegetarian
          </label>
          <div>
            <label className={labelCls}>Photo</label>
            <input
              key={fileKey}
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0] || null)}
              className={fileCls}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={primaryBtn}>
              {busy ? "Please wait..." : editingId ? "Update" : "Add dish"}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className={ghostBtn}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div>
          <div className="mb-4 space-y-3">
            <input
              type="text"
              placeholder="Search dishes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={inputCls}
            />
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[{ _id: "all", name: "All" }, ...categories].map((cat) => (
                <button
                  key={cat._id}
                  onClick={() => setCatFilter(cat._id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 ${
                    catFilter === cat._id
                      ? "bg-brand text-white ring-brand"
                      : "bg-card text-ink ring-line"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed size={28} />}
              title="No dishes found"
              message={
                items.length === 0
                  ? "Add your first dish using the form."
                  : "Try a different search or category."
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item) => (
                <div key={item._id} className={cardCls}>
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-32 w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="flex h-32 w-full items-center justify-center rounded-2xl bg-bg text-muted">
                      <UtensilsCrossed size={26} />
                    </div>
                  )}
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <VegMark isVeg={item.isVeg} />
                      <h3 className="truncate font-bold">{item.name}</h3>
                    </div>
                    <span className="font-extrabold">₹{item.price}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {item.categoryId?.name || "No category"} •{" "}
                    <span className={item.isAvailable ? "text-ok" : "text-bad"}>
                      {item.isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </p>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">
                    {item.description || "No description"}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button onClick={() => startEdit(item)} className={ghostBtn}>
                      Edit
                    </button>
                    <button onClick={() => toggleAvailable(item)} className={ghostBtn}>
                      {item.isAvailable ? "Hide" : "Show"}
                    </button>
                    <button onClick={() => remove(item)} className={dangerBtn}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MenuItemsTab;