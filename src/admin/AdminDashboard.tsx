import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { errMsg, fetchSummary, inr, type UserSummary } from "./adminApi.ts";

type SortKey = "name" | "capital_desc" | "capital_asc";

export function AdminDashboard() {
  const [rows, setRows] = useState<UserSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [minCap, setMinCap] = useState("");
  const [maxCap, setMaxCap] = useState("");
  const [sort, setSort] = useState<SortKey>("name");

  useEffect(() => {
    fetchSummary().then(setRows).catch((e: unknown) => setErr(errMsg(e)));
  }, []);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const min = minCap.trim() === "" ? null : Number(minCap);
    const max = maxCap.trim() === "" ? null : Number(maxCap);
    const list = (rows ?? []).filter((r) => {
      if (s && !r.name.toLowerCase().includes(s) && !r.whatsapp.includes(s)) return false;
      if (min != null && Number.isFinite(min) && r.capital < min) return false;
      if (max != null && Number.isFinite(max) && r.capital > max) return false;
      return true;
    });
    if (sort === "capital_desc") list.sort((a, b) => b.capital - a.capital);
    else if (sort === "capital_asc") list.sort((a, b) => a.capital - b.capital);
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [rows, q, minCap, maxCap, sort]);

  if (err) return <p className="adm-err">{err}</p>;
  if (!rows) return <p className="adm-note">Loading…</p>;

  const sum = (list: UserSummary[], k: "total_trades" | "open_trades" | "realized_pl") =>
    list.reduce((a, r) => a + r[k], 0);
  const totalPl = sum(shown, "realized_pl");
  const filtered = shown.length !== rows.length;

  return (
    <>
      <div className="adm-cards">
        <div><span>{filtered ? "Users (filtered)" : "Users"}</span><b>{shown.length}</b></div>
        <div><span>Total trades</span><b>{sum(shown, "total_trades")}</b></div>
        <div><span>Open positions</span><b>{sum(shown, "open_trades")}</b></div>
        <div>
          <span>Total realized P/L</span>
          <b className={totalPl >= 0 ? "gain" : "loss"}>{inr(totalPl)}</b>
        </div>
      </div>

      <div className="adm-row adm-filters">
        <label className="adm-grow">
          Search
          <input
            className="adm-search"
            placeholder="Name or WhatsApp number"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <label>
          Min capital
          <input type="number" inputMode="numeric" placeholder="e.g. 50000" value={minCap} onChange={(e) => setMinCap(e.target.value)} />
        </label>
        <label>
          Max capital
          <input type="number" inputMode="numeric" placeholder="e.g. 100000" value={maxCap} onChange={(e) => setMaxCap(e.target.value)} />
        </label>
        <label>
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="name">Name (A–Z)</option>
            <option value="capital_desc">Capital: high to low</option>
            <option value="capital_asc">Capital: low to high</option>
          </select>
        </label>
        {(q || minCap || maxCap || sort !== "name") && (
          <button onClick={() => { setQ(""); setMinCap(""); setMaxCap(""); setSort("name"); }}>
            Clear
          </button>
        )}
      </div>

      <div className="adm-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th><th>WhatsApp</th><th>Capital</th><th>Trades</th>
              <th>Open</th><th>P/L</th><th>Current capital</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr><td colSpan={7} className="adm-note">No users match these filters.</td></tr>
            ) : (
              shown.map((r) => (
                <tr key={r.user_id}>
                  <td><Link to={`/admin/users/${r.user_id}`}>{r.name}</Link></td>
                  <td>{r.whatsapp}</td>
                  <td>{inr(r.capital)}</td>
                  <td>{r.total_trades}</td>
                  <td>{r.open_trades}</td>
                  <td className={r.realized_pl >= 0 ? "gain" : "loss"}>{inr(r.realized_pl)}</td>
                  <td>{inr(r.current_capital)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}