import { useEffect, useState, type FormEvent } from "react";
import { todayInIsrael } from "../../shared/pantry/expiry";
import { UNITS, type Unit } from "../../shared/pantry/units";
import { api } from "../api";
import { supabase } from "../supabase";
import { errorText, Message } from "../ui";

interface Item {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  expiresOn: string | null;
}

const UNIT_LABELS: Record<Unit, string> = {
  pcs: "pcs (pieces)",
  g: "g",
  kg: "kg",
  lb: "lb",
  oz: "oz",
  ml: "ml",
  l: "l",
};

const fmt = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${iso}T00:00:00`).getTime() - today.getTime()) / 86_400_000);
}

function Expiry({ iso }: { iso: string | null }) {
  if (!iso) return <span className="muted">No expiry date</span>;
  const d = daysUntil(iso);
  const date = new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  if (d < 0) return <span className="badge badge-bad">Expired {date}</span>;
  if (d <= 3) return <span className="badge badge-warn">{d === 0 ? "Expires today" : `Expires in ${d} day${d === 1 ? "" : "s"}`}</span>;
  return <span className="muted">Expires {date}</span>;
}

export function Pantry({ displayName }: { displayName: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  async function load() {
    try {
      const res = await api<{ items: Item[] }>("/api/pantry");
      setItems(res.items);
    } catch (err) {
      setError(errorText(err));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function remove(item: Item) {
    if (!window.confirm(`Remove ${item.name} from your pantry?`)) return;
    setError("");
    try {
      await api(`/api/pantry/${item.id}`, { method: "DELETE" });
      setNotice(`Removed ${item.name}.`);
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">🥕 Pantry Chef</div>
        <div className="who">
          <span>{displayName}</span>
          <button className="ghost" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>
      <main className="page">
        <h1>My pantry</h1>
        <AddItem
          onAdded={async (msg) => {
            setError("");
            setNotice(msg);
            await load();
          }}
          onError={(msg) => {
            setNotice("");
            setError(msg);
          }}
        />
        <Message kind="error">{error}</Message>
        <Message kind="success">{notice}</Message>

        {items === null ? (
          <p className="muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="empty">Your pantry is empty. Add what you have at home above.</p>
        ) : (
          <ul className="items">
            {items.map((item) =>
              editingId === item.id ? (
                <EditItem
                  key={item.id}
                  item={item}
                  onCancel={() => setEditingId(null)}
                  onSaved={async (msg) => {
                    setEditingId(null);
                    setError("");
                    setNotice(msg);
                    await load();
                  }}
                  onError={(msg) => {
                    setNotice("");
                    setError(msg);
                  }}
                />
              ) : (
                <li key={item.id} className={item.quantity === 0 ? "out" : ""}>
                  <div className="item-main">
                    <strong>{item.name}</strong>
                    <span className="qty">
                      {fmt.format(item.quantity)} {item.unit}
                      {item.quantity === 0 && <span className="badge">Out</span>}
                    </span>
                  </div>
                  <div className="item-meta">
                    <Expiry iso={item.expiresOn} />
                    <span className="actions">
                      <button className="ghost" onClick={() => setEditingId(item.id)}>
                        Edit
                      </button>
                      <button className="ghost danger" onClick={() => void remove(item)}>
                        Remove
                      </button>
                    </span>
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </main>
    </>
  );
}

function UnitSelect({ value, onChange }: { value: Unit; onChange: (u: Unit) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as Unit)} aria-label="Unit">
      {UNITS.map((u) => (
        <option key={u} value={u}>
          {UNIT_LABELS[u]}
        </option>
      ))}
    </select>
  );
}

function AddItem({ onAdded, onError }: { onAdded: (msg: string) => Promise<void>; onError: (msg: string) => void }) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState<Unit>("pcs");
  const [expiresOn, setExpiresOn] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ item: Item; merged: boolean }>("/api/pantry", {
        method: "POST",
        body: { name, quantity: Number(quantity), unit, expiresOn: expiresOn || null },
      });
      setName("");
      setQuantity("");
      setExpiresOn("");
      await onAdded(
        res.merged
          ? `Added to your ${res.item.name}: you now have ${fmt.format(res.item.quantity)} ${res.item.unit}.`
          : `Added ${res.item.name}.`,
      );
    } catch (err) {
      onError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="add" onSubmit={submit}>
      <label className="grow">
        Item
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tomatoes" maxLength={100} required />
      </label>
      <label className="qty-field">
        Amount
        <input type="number" inputMode="decimal" min="0.001" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
      </label>
      <label>
        Unit
        <UnitSelect value={unit} onChange={setUnit} />
      </label>
      <label>
        Expires (optional)
        <input type="date" min={todayInIsrael()} value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
      </label>
      <button type="submit" disabled={busy}>
        {busy ? "Adding…" : "Add"}
      </button>
    </form>
  );
}

function EditItem({
  item,
  onCancel,
  onSaved,
  onError,
}: {
  item: Item;
  onCancel: () => void;
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}) {
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [unit, setUnit] = useState<Unit>(item.unit);
  const [expiresOn, setExpiresOn] = useState(item.expiresOn ?? "");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      // Send the date only if it changed, so an item that has already expired can still have its amount edited.
      const dateChanged = (expiresOn || null) !== item.expiresOn;
      const res = await api<{ item: Item }>(`/api/pantry/${item.id}`, {
        method: "PATCH",
        body: { name, quantity: Number(quantity), unit, ...(dateChanged ? { expiresOn: expiresOn || null } : {}) },
      });
      await onSaved(`Saved ${res.item.name}.`);
    } catch (err) {
      onError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="editing">
      <form className="add" onSubmit={submit}>
        <label className="grow">
          Item
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoFocus />
        </label>
        <label className="qty-field">
          Amount
          <input type="number" inputMode="decimal" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        </label>
        <label>
          Unit
          <UnitSelect value={unit} onChange={setUnit} />
        </label>
        <label>
          Expires
          {/* No lower limit while the original (possibly expired) date is unchanged, so the form can still be saved. */}
          <input
            type="date"
            min={expiresOn === (item.expiresOn ?? "") ? undefined : todayInIsrael()}
            value={expiresOn}
            onChange={(e) => setExpiresOn(e.target.value)}
          />
        </label>
        <span className="actions">
          <button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        </span>
      </form>
    </li>
  );
}
