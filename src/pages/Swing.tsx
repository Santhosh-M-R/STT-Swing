import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Shell } from "../components/Shell.tsx";
import { useAuth } from "../context/useAuth.ts";
import { formatDate, formatQty, parseExit, parsePositive, todayISO } from "../lib/format.ts";
import { fetchPositions } from "../lib/positions.ts";
import { requireSupabase } from "../lib/supabase.ts";
import type { Position } from "../types.ts";

type Draft = {
  date: string;
  exitDate: string;                  // ← add
  stock: string;
  entryPrice: string;
  qty: string;
  exitPrice: string;
};

function draftFrom(position: Position | null): Draft {
  if (!position) {
    return { date: todayISO(), exitDate: "", stock: "", entryPrice: "", qty: "", exitPrice: "" };
  }
  return {
    date: position.entry_date,
    exitDate: position.exit_date ?? "",       // ← add
    stock: position.stock_name,
    entryPrice: String(position.entry_price),
    qty: String(position.qty),
    exitPrice: position.exit_price == null ? "" : String(position.exit_price),
  };
}

export function Swing() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const [browsingEdits, setBrowsingEdits] = useState(false);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const editing = Boolean(id) || browsingEdits;

  useEffect(() => {
    let cancelled = false;
    fetchPositions()
      .then((rows) => {
        if (!cancelled) setPositions(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setLoadError(caught instanceof Error ? caught.message : "Could not load entries.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = positions.find((position) => position.id === id) ?? null;
  const missing = Boolean(id) && loaded && !selected;

  return (
    <Shell>
      <div className="swing-layout">
        <div className="modes">
          <button
            type="button"
            className={editing ? "mode" : "mode active"}
            onClick={() => {
              setBrowsingEdits(false);
              if (id) navigate("/swing");
            }}
          >
            Add new entry
          </button>
          <button type="button" className={editing ? "mode active" : "mode"} onClick={() => setBrowsingEdits(true)}>
            Edit old entry
          </button>
          {editing ? (
            <label className="field picker">
              <span>Choose entry</span>
              {loadError ? <small>{loadError}</small> : null}
              {!loadError && loaded && positions.length === 0 ? <small>No entries yet. Add one first.</small> : null}
              {positions.length > 0 ? (
                <select
                  className="input"
                  value={id ?? ""}
                  onChange={(event) => {
                    if (event.target.value) navigate(`/swing/${event.target.value}`);
                  }}
                >
                  <option value="">Select an entry</option>
                  {positions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {formatDate(position.entry_date)} · {position.stock_name} · {formatQty(position.qty)}
                    </option>
                  ))}
                </select>
              ) : null}
            </label>
          ) : null}
        </div>

        {id && !loaded ? (
          <p className="form-note">Loading entry…</p>
        ) : missing ? (
          <p className="banner" role="alert">
            That entry is not on this account.
          </p>
        ) : editing && !id ? (
          <p className="form-note">Pick an entry to update its date, stock, price, quantity, or exit.</p>
        ) : (
          <EntryForm key={id ?? "new"} position={selected} userId={session?.user.id ?? ""} />
        )}
      </div>
    </Shell>
  );
}

function EntryForm({ position, userId }: { position: Position | null; userId: string }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(() => draftFrom(position));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const editing = position != null;

  function update(key: keyof Draft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    const entry = parsePositive(draft.entryPrice);
    const shares = parsePositive(draft.qty);
    const exit = editing ? parseExit(draft.exitPrice) : null;
    if (!draft.date) next.date = "Choose a date.";
    if (!draft.stock.trim()) next.stock = "Enter the stock name.";
    if (entry == null) next.entry = "Enter an entry price above 0.";
    if (shares == null) next.qty = "Enter a quantity above 0.";
    if (exit === undefined) next.exit = "Exit price cannot be negative.";
    if (exit != null && !draft.exitDate) next.exitDate = "Choose the exit date.";
    if (exit == null && draft.exitDate) next.exitDate = "Add an exit price, or clear the exit date.";
    if (draft.exitDate && draft.date && draft.exitDate < draft.date) next.exitDate = "Exit date cannot be before the entry date.";
    setFieldErrors(next);
    setFormError("");
    if (Object.keys(next).length || entry == null || shares == null || exit === undefined || !userId) return;

    setPending(true);
    try {
      const client = requireSupabase();
      const payload = {
        entry_date: draft.date,
        exit_date: draft.exitDate || null,          // ← add
        stock_name: draft.stock.trim().toUpperCase(),
        qty: shares,
        entry_price: entry,
        exit_price: exit,
      };
      if (position) {
        const { error } = await client.from("positions").update(payload).eq("id", position.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await client.from("positions").insert({ ...payload, user_id: userId, exit_price: null });
        if (error) throw new Error(error.message);
      }
      navigate("/", { replace: true });
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Could not save this entry.");
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!position) return;
    if (!window.confirm(`Delete ${position.stock_name} on ${formatDate(position.entry_date)}?`)) return;
    setPending(true);
    setFormError("");
    try {
      const client = requireSupabase();
      const { error } = await client.from("positions").delete().eq("id", position.id);
      if (error) throw new Error(error.message);
      navigate("/", { replace: true });
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Could not delete this entry.");
      setPending(false);
    }
  }

  return (
    <form className="form-card stack" onSubmit={handleSubmit} noValidate>
      {formError ? (
        <p className="banner" role="alert">
          {formError}
        </p>
      ) : null}
      <label className="field">
        <span>Entry date</span>
        <input className={fieldErrors.date ? "input invalid" : "input"} type="date" value={draft.date} onChange={(event) => update("date", event.target.value)} />
        {fieldErrors.date ? <small>{fieldErrors.date}</small> : null}
      </label>
      <label className="field">
        <span>Stock name</span>
        <input
          className={fieldErrors.stock ? "input invalid" : "input"}
          value={draft.stock}
          placeholder="RELIANCE"
          onChange={(event) => update("stock", event.target.value)}
        />
        {fieldErrors.stock ? <small>{fieldErrors.stock}</small> : null}
      </label>
      <label className="field">
        <span>Entry price</span>
        <input
          className={fieldErrors.entry ? "input invalid" : "input"}
          inputMode="decimal"
          value={draft.entryPrice}
          onChange={(event) => update("entryPrice", event.target.value)}
        />
        {fieldErrors.entry ? <small>{fieldErrors.entry}</small> : null}
      </label>
      <label className="field">
        <span>Qty</span>
        <input className={fieldErrors.qty ? "input invalid" : "input"} inputMode="decimal" value={draft.qty} onChange={(event) => update("qty", event.target.value)} />
        {fieldErrors.qty ? <small>{fieldErrors.qty}</small> : null}
      </label>
      {editing ? (
        <>
          <label className="field">
            <span>Exit price</span>
            <input
              className={fieldErrors.exit ? "input invalid" : "input"}
              inputMode="decimal"
              placeholder="Leave blank if still open"
              value={draft.exitPrice}
              onChange={(event) => {
                const value = event.target.value;
                update("exitPrice", value);
                if (!value.trim()) update("exitDate", "");
                else if (!draft.exitDate) update("exitDate", todayISO());
              }}
            />
            {fieldErrors.exit ? <small>{fieldErrors.exit}</small> : <small className="hint">Leave blank while the trade is open.</small>}
          </label>
          <label className="field">
            <span>Exit date</span>
            <input
              className={fieldErrors.exitDate ? "input invalid" : "input"}
              type="date"
              value={draft.exitDate}
              onChange={(event) => update("exitDate", event.target.value)}
            />
            {fieldErrors.exitDate ? <small>{fieldErrors.exitDate}</small> : <small className="hint">Leave blank while the trade is open.</small>}
          </label>
        </>
      ) : null}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : editing ? "Update entry" : "Save entry"}
      </button>
      {editing ? (
        <button className="btn ghost" type="button" disabled={pending} onClick={() => void handleDelete()}>
          Delete entry
        </button>
      ) : null}
    </form>
  );
}
