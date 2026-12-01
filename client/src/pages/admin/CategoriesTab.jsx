import { useCallback, useEffect, useState } from "react";
import { Tags } from "lucide-react";
import api from "../../utils/api.js";
import EmptyState from "../../components/EmptyState.jsx";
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

function CategoriesTab() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [fileKey, setFileKey] = useState(0);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get("/categories");
      setCategories(res.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setImage(null);
    setEditingId(null);
    setFileKey((k) => k + 1);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Category name is required");
      return;
    }
    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description);
    if (image) formData.append("image", image);

    setBusy(true);
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, formData);
        toast.success("Category updated");
      } else {
        await api.post("/categories", formData);
        toast.success("Category added");
      }
      resetForm();
      await fetchCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat._id);
    setName(cat.name);
    setDescription(cat.description || "");
    setImage(null);
    setFileKey((k) => k + 1);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleActive = async (cat) => {
    try {
      await api.put(`/categories/${cat._id}`, { isActive: !cat.isActive });
      fetchCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (cat) => {
    if (!window.confirm(`Delete "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat._id}`);
      toast.success("Category deleted");
      fetchCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <p className="text-muted">Loading categories...</p>;
  if (error && categories.length === 0) {
    return (
      <EmptyState
        icon={<Tags size={28} />}
        title="We couldn't load the categories"
        message={error}
        actionLabel="Try again"
        onAction={fetchCategories}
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
        {showForm ? "Close form" : "Add category"}
      </button>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
        <form
          onSubmit={handleSubmit}
          className={`${cardCls} space-y-3 lg:sticky lg:top-40 ${
            showForm ? "block" : "hidden"
          } lg:block`}
        >
          <h2 className="text-lg font-extrabold">
            {editingId ? "Edit category" : "Add category"}
          </h2>
          <div>
            <label className={labelCls}>Name</label>
            <input
              type="text"
              placeholder="e.g. Starters"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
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
              {busy ? "Please wait..." : editingId ? "Update" : "Add category"}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className={ghostBtn}>
                Cancel
              </button>
            )}
          </div>
        </form>

        {categories.length === 0 ? (
          <EmptyState
            icon={<Tags size={28} />}
            title="No categories yet"
            message="Create categories first, then add dishes to them."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((cat) => (
              <div key={cat._id} className={cardCls}>
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-28 w-full rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-28 w-full items-center justify-center rounded-2xl bg-bg text-xs text-muted">
                    No photo
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <h3 className="truncate font-bold">{cat.name}</h3>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      cat.isActive
                        ? "bg-ok/10 text-ok"
                        : "bg-bg text-muted ring-1 ring-line"
                    }`}
                  >
                    {cat.isActive ? "Visible" : "Hidden"}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">
                  {cat.description || "No description"}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button onClick={() => startEdit(cat)} className={ghostBtn}>
                    Edit
                  </button>
                  <button onClick={() => toggleActive(cat)} className={ghostBtn}>
                    {cat.isActive ? "Hide" : "Show"}
                  </button>
                  <button onClick={() => remove(cat)} className={dangerBtn}>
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

export default CategoriesTab;