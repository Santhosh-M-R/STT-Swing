import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { errMsg, fetchSummary, inr, type UserSummary } from "./adminApi.ts";

export function AdminDashboard() {
  const [rows, setRows] = useState<UserSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    fetchSummary().then(setRows).catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => !s || r.name.toLowerCase().includes(s) || r.whatsapp.includes(s));
  }, [rows, q]);

  if (err) return <p className="adm-err">{err}</p>;
  if (!rows) return <p className="adm-note">Loading…</p>;

  const sum = (k: "total_trades" | "open_trades" | "realized_pl") =>
    rows.reduce((a, r) => a + r[k], 0);
  const totalPl = sum("realized_pl");

  return (
    <>
      <div className="adm-cards">
        <div><span>Users</span><b>{rows.length}</b></div>
        <div><span>Total trades</span><b>{sum("total_trades")}</b></div>
        <div><span>Open positions</span><b>{sum("open_trades")}</b></div>
        <div>
          <span>Total realized P/L</span>
          <b className={totalPl >= 0 ? "gain" : "loss"}>{inr(totalPl)}</b>
        </div>
      </div>

      <input
        className="adm-search"
        placeholder="Search name or WhatsApp number"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="adm-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th><th>WhatsApp</th><th>Capital</th><th>Trades</th>
              <th>Open</th><th>P/L</th><th>Current capital</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.user_id}>
                <td><Link to={`/admin/users/${r.user_id}`}>{r.name}</Link></td>
                <td>{r.whatsapp}</td>
                <td>{inr(r.capital)}</td>
                <td>{r.total_trades}</td>
                <td>{r.open_trades}</td>
                <td className={r.realized_pl >= 0 ? "gain" : "loss"}>{inr(r.realized_pl)}</td>
                <td>{inr(r.current_capital)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
