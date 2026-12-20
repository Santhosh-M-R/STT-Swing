import { useState } from "react";
import { errMsg, updatePosition, type AdminPosition } from "./adminApi.ts";

type Props = { position: AdminPosition; onClose: () => void; onSaved: () => void };

export function EditPositionModal({ position, onClose, onSaved }: Props) {
  const [f, setF] = useState({
    entry_date: position.entry_date,
    exit_date: position.exit_date ?? "",
    stock_name: position.stock_name,
    qty: String(position.qty),
    entry_price: String(position.entry_price),
    exit_price: position.exit_price == null ? "" : String(position.exit_price),
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function save() {
    setErr("");
    if (!f.stock_name.trim()) return setErr("Stock name is required");
    if (!(Number(f.qty) > 0)) return setErr("Qty must be greater than 0");
    if (!(Number(f.entry_price) > 0)) return setErr("Entry price must be greater than 0");
    if (f.exit_price !== "" && !(Number(f.exit_price) >= 0)) return setErr("Invalid exit price");
    if (f.exit_price !== "" && !f.exit_date) return setErr("Add an exit date for a closed trade");
    if (f.exit_price === "" && f.exit_date) return setErr("Add an exit price, or clear the exit date");
    if (f.exit_date && f.exit_date < f.entry_date) return setErr("Exit date cannot be before entry date");
    if (!window.confirm("Save changes to this entry? The change will be logged.")) return;
    setBusy(true);
    try {
      await updatePosition(position.id, {
        entry_date: f.entry_date,
        exit_date: f.exit_date === "" ? null : f.exit_date,
        stock_name: f.stock_name.trim(),
        qty: Number(f.qty),
        entry_price: Number(f.entry_price),
        exit_price: f.exit_price === "" ? null : Number(f.exit_price),
      });
      onSaved();
    } catch (e) {
      setErr(errMsg(e));
      setBusy(false);
    }
  }

  return (
    <div className="adm-modal-bg" onClick={onClose}>
      <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit entry</h3>
        <label>
          Entry date
          <input type="date" value={f.entry_date} onChange={set("entry_date")} />
        </label>
        <label>
          Exit date (blank = open)
          <input type="date" value={f.exit_date} onChange={set("exit_date")} />
        </label>
        <label>
          Stock name
          <input value={f.stock_name} onChange={set("stock_name")} />
        </label>
        <label>
          Qty
          <input type="number" value={f.qty} onChange={set("qty")} />
        </label>
        <label>
          Entry price
          <input type="number" step="any" value={f.entry_price} onChange={set("entry_price")} />
        </label>
        <label>
          Exit price (blank = open)
          <input
            type="number"
            step="any"
            value={f.exit_price}
            onChange={(e) => {
              const v = e.target.value;
              setF((cur) => ({ ...cur, exit_price: v, exit_date: v.trim() === "" ? "" : cur.exit_date }));
            }}
          />
        </label>
        {err && <p className="adm-err">{err}</p>}
        <div className="adm-row">
          <button onClick={onClose}>Cancel</button>
          <button className="primary" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}