import { useCallback, useEffect, useState } from "react";
import { QrCode } from "lucide-react";
import api from "../../utils/api.js";
import EmptyState from "../../components/EmptyState.jsx";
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

function TablesTab() {
  const toast = useToast();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [busy, setBusy] = useState(false);

  const fetchTables = useCallback(async () => {
    try {
      const res = await api.get("/tables");
      setTables(res.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  const addTable = async (e) => {
    e.preventDefault();
    const n = Number(tableNumber);
    if (!Number.isInteger(n) || n < 1) {
      toast.error("Enter a valid table number");
      return;
    }
    setBusy(true);
    try {
      await api.post("/tables", { tableNumber: n });
      setTableNumber("");
      toast.success(`Table ${n} created`);
      await fetchTables();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (table) => {
    try {
      await api.patch(`/tables/${table._id}`, { isActive: !table.isActive });
      fetchTables();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const regenerate = async (table) => {
    if (
      !window.confirm(
        `Regenerate the QR for Table ${table.tableNumber}? The printed QR will stop working.`,
      )
    )
      return;
    setBusy(true);
    try {
      await api.post(`/tables/${table._id}/regenerate-qr`);
      toast.success("New QR generated");
      await fetchTables();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (table) => {
    if (!window.confirm(`Delete Table ${table.tableNumber}? This cannot be undone.`))
      return;
    try {
      await api.delete(`/tables/${table._id}`);
      toast.success("Table deleted");
      fetchTables();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const copyLink = async (table) => {
    const link = `${window.location.origin}/menu?token=${table.qrToken}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Menu link copied");
    } catch {
      toast.info(link);
    }
  };

  if (loading) return <p className="text-muted">Loading tables...</p>;
  if (error && tables.length === 0) {
    return (
      <EmptyState
        icon={<QrCode size={28} />}
        title="We couldn't load the tables"
        message={error}
        actionLabel="Try again"
        onAction={fetchTables}
      />
    );
  }

  const sorted = [...tables].sort((a, b) => a.tableNumber - b.tableNumber);

  return (
    <div>
      <form onSubmit={addTable} className={`${cardCls} mb-6 flex flex-wrap items-end gap-3`}>
        <div className="min-w-40 flex-1">
          <label className={labelCls}>New table</label>
          <input
            type="number"
            min="1"
            placeholder="Table number"
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            className={inputCls}
          />
        </div>
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? "Please wait..." : "Add table"}
        </button>
      </form>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<QrCode size={28} />}
          title="No tables yet"
          message="Add your first table above. A QR code is created automatically."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sorted.map((table) => (
            <div key={table._id} className={cardCls}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Table {table.tableNumber}</h2>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    table.isActive ? "bg-ok/10 text-ok" : "bg-bg text-muted ring-1 ring-line"
                  }`}
                >
                  {table.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              {table.qrCode ? (
                <img
                  src={table.qrCode}
                  alt={`QR code for table ${table.tableNumber}`}
                  className="mx-auto mt-4 h-40 w-40 rounded-2xl bg-white p-2 ring-1 ring-line"
                />
              ) : (
                <p className="mt-4 text-center text-sm text-muted">No QR yet</p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={() => copyLink(table)} className={ghostBtn}>
                  Copy link
                </button>
                <a
                  href={table.qrCode}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ghostBtn} text-center`}
                >
                  Open QR
                </a>
                <button onClick={() => toggleActive(table)} className={ghostBtn}>
                  {table.isActive ? "Deactivate" : "Activate"}
                </button>
                <button onClick={() => regenerate(table)} disabled={busy} className={ghostBtn}>
                  New QR
                </button>
                <button
                  onClick={() => remove(table)}
                  className={`${dangerBtn} col-span-2`}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TablesTab;