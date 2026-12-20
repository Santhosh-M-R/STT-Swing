import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  deletePosition, errMsg, fetchAudit, fetchPositions, fetchProfile, inr, pl, updateProfile,
  type AdminPosition, type AuditRow,
} from "./adminApi.ts";
import type { Profile } from "../types.ts";
import { EditPositionModal } from "./EditPositionModal.tsx";
import { PositionsTable } from "./PositionsTable.tsx";

export function AdminUserDetail() {
  const { id = "" } = useParams();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rows, setRows] = useState<AdminPosition[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [editing, setEditing] = useState<AdminPosition | null>(null);
  const [form, setForm] = useState({ name: "", whatsapp: "", capital: "" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const [p, r, a] = await Promise.all([fetchProfile(id), fetchPositions({ userId: id }), fetchAudit(id)]);
      setProfile(p);
      setRows(r);
      setAudit(a);
      setForm({ name: p.name, whatsapp: p.whatsapp, capital: String(p.capital) });
    } catch (e) {
      setMsg(errMsg(e));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveProfile() {
    setMsg("");
    if (!form.name.trim()) return setMsg("Name is required");
    if (!/^[6-9][0-9]{9}$/.test(form.whatsapp)) return setMsg("WhatsApp must be a 10-digit Indian number");
    if (!(Number(form.capital) > 0)) return setMsg("Capital must be greater than 0");
    if (!window.confirm("Save profile changes? The change will be logged.")) return;
    try {
      await updateProfile(id, { name: form.name.trim(), whatsapp: form.whatsapp, capital: Number(form.capital) });
      setMsg("Profile saved");
      await load();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  async function remove(p: AdminPosition) {
    if (!window.confirm(`Delete ${p.stock_name} (${p.entry_date})? This is logged but cannot be undone.`)) return;
    try {
      await deletePosition(p.id);
      await load();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  if (!profile) return <p className="adm-note">{msg || "Loading…"}</p>;

  const realized = rows.reduce((a, p) => a + (pl(p) ?? 0), 0);
  const used = rows.reduce((a, p) => (p.exit_price == null ? a + p.entry_price * p.qty : a), 0);
  const current = profile.capital + realized;
  const unused = current - used;

  return (
    <>
      <Link to="/admin">← All users</Link>
      <h2>{profile.name}</h2>
      <p className="adm-note">{profile.email} · Starting capital {inr(profile.capital)}</p>
      <div className="adm-cards">
        <div><span>Current capital</span><b>{inr(current)}</b></div>
        <div><span>Capital used</span><b>{inr(used)}</b></div>
        <div><span>Capital unused</span><b className={unused < 0 ? "loss" : ""}>{inr(unused)}</b></div>
        <div><span>Realized P/L</span><b className={realized >= 0 ? "gain" : "loss"}>{inr(realized)}</b></div>
      </div>

      <section className="adm-box">
        <h3>Profile</h3>
        <div className="adm-row">
          <label>
            Name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            WhatsApp
            <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
          </label>
          <label>
            Starting capital
            <input type="number" value={form.capital} onChange={(e) => setForm({ ...form, capital: e.target.value })} />
          </label>
          <button className="primary" onClick={() => void saveProfile()}>Save</button>
        </div>
        {msg && <p className="adm-note">{msg}</p>}
      </section>

      <h3>Entries</h3>
      <PositionsTable rows={rows} onEdit={setEditing} onDelete={(p) => void remove(p)} />

      <h3>Recent admin changes</h3>
      {audit.length === 0 ? (
        <p className="adm-note">No admin edits yet.</p>
      ) : (
        <ul className="adm-audit">
          {audit.map((a) => (
            <li key={a.id}>
              {new Date(a.created_at).toLocaleString()} — {a.action}
              {a.field ? ` ${a.field}: ${a.old_value ?? "—"} → ${a.new_value ?? "—"}` : " (row removed)"}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <EditPositionModal
          position={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}
    </>
  );
}