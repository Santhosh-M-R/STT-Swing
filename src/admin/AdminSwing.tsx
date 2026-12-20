import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deletePosition, errMsg, fetchPositions, fetchProfiles,
  type AdminPosition, type PositionFilters,
} from "./adminApi.ts";
import { EditPositionModal } from "./EditPositionModal.tsx";
import { PositionsTable } from "./PositionsTable.tsx";

export function AdminSwing() {
  const [filters, setFilters] = useState<Required<PositionFilters>>({
    userId: "", stock: "", status: "all", from: "", to: "",
  });
  const [rows, setRows] = useState<AdminPosition[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [editing, setEditing] = useState<AdminPosition | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetchProfiles().then(setUsers).catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  const load = useCallback(() => {
    fetchPositions(filters).then(setRows).catch((e: unknown) => setErr(errMsg(e)));
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const names = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u.name])), [users]);
  const set = (k: keyof typeof filters) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setFilters({ ...filters, [k]: e.target.value });

  async function remove(p: AdminPosition) {
    if (!window.confirm(`Delete ${p.stock_name} (${p.entry_date}) for ${names[p.user_id] ?? "user"}? This is logged but cannot be undone.`)) return;
    try {
      await deletePosition(p.id);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  return (
    <>
      <div className="adm-row adm-filters">
        <select value={filters.userId} onChange={set("userId")}>
          <option value="">All users</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
        <input placeholder="Stock" value={filters.stock} onChange={set("stock")} />
        <select value={filters.status} onChange={set("status")}>
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
        <input type="date" value={filters.from} onChange={set("from")} />
        <input type="date" value={filters.to} onChange={set("to")} />
      </div>
      {err && <p className="adm-err">{err}</p>}
      <PositionsTable rows={rows} names={names} onEdit={setEditing} onDelete={(p) => void remove(p)} />
      <p className="adm-note">Showing up to 500 most recent entries.</p>
      {editing && (
        <EditPositionModal
          position={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}
