import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shell } from "../components/Shell.tsx";
import { useAuth } from "../context/useAuth.ts";
import {
  accountTier, formatCapital, formatDate, formatInr, formatPnl, formatQty, profitLoss,
} from "../lib/format.ts";
import { fetchPositions } from "../lib/positions.ts";
import type { Position } from "../types.ts";

type StatusFilter = "all" | "open" | "closed";

// Filters appear once a user has this many entries (or while a filter is active).
const FILTER_MIN_ENTRIES = 5;

export function Home() {
  const { profile, profileError } = useAuth();
  const navigate = useNavigate();
  const [positions, setPositions] = useState<Position[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<StatusFilter>("all");
  const [stockQuery, setStockQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchPositions()
      .then((rows) => {
        if (!cancelled) setPositions(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Could not load entries.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtersActive = status !== "all" || stockQuery.trim() !== "" || fromDate !== "" || toDate !== "";

  // Filters apply to the table only. Capital figures below always use ALL entries.
  const visible = useMemo(() => {
    const s = stockQuery.trim().toLowerCase();
    return positions.filter((p) => {
      if (status === "open" && p.exit_price != null) return false;
      if (status === "closed" && p.exit_price == null) return false;
      if (s && !p.stock_name.toLowerCase().includes(s)) return false;
      if (fromDate && p.entry_date < fromDate) return false;
      if (toDate && p.entry_date > toDate) return false;
      return true;
    });
  }, [positions, status, stockQuery, fromDate, toDate]);

  function clearFilters() {
    setStatus("all");
    setStockQuery("");
    setFromDate("");
    setToDate("");
  }

  const realized = positions.reduce((sum, p) => sum + (profitLoss(p.entry_price, p.exit_price, p.qty) ?? 0), 0);
  const shownRealized = visible.reduce((sum, p) => sum + (profitLoss(p.entry_price, p.exit_price, p.qty) ?? 0), 0);
  const hasClosedShown = visible.some((p) => p.exit_price != null);

  const startCapital = profile?.capital ?? 0;
  const runningCapital = startCapital + realized;
  const capitalUsed = positions.reduce((sum, p) => (p.exit_price == null ? sum + p.entry_price * p.qty : sum), 0);
  const capitalUnused = runningCapital - capitalUsed;
  const tier = accountTier(runningCapital);
  const growthPct = startCapital > 0 ? (realized / startCapital) * 100 : 0;

  return (
    <Shell wide>
      <h1 className="section-title">Position details</h1>
      {profileError ? (
        <p className="banner" role="alert">
          {profileError}
        </p>
      ) : null}
      {error ? (
        <p className="banner" role="alert">
          {error}
        </p>
      ) : null}

      {positions.length >= FILTER_MIN_ENTRIES || filtersActive ? (
        <div className="home-filters">
          <label className="field">
            <span>Status</span>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
              <option value="all">All</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <label className="field">
            <span>Stock</span>
            <input
              className="input"
              type="search"
              placeholder="Search stock"
              value={stockQuery}
              onChange={(e) => setStockQuery(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Entry from</span>
            <input className="input" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </label>
          <label className="field">
            <span>Entry to</span>
            <input className="input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </label>
          {filtersActive ? (
            <button type="button" className="btn ghost" onClick={clearFilters}>
              Clear
            </button>
          ) : null}
        </div>
      ) : null}
      {filtersActive ? (
        <p className="form-note">
          Showing {visible.length} of {positions.length} entries
        </p>
      ) : null}

      <div className="table-wrap">
        <table>
          <caption className="sr-only">Swing positions</caption>
          <thead>
            <tr>
              <th>Entry date</th>
              <th>Exit date</th>
              <th>Stock name</th>
              <th className="num">Qty</th>
              <th className="num">Entry Price</th>
              <th className="num">Exit Price</th>
              <th className="num" title="(Exit price − Entry price) × Qty">
                Profit/Loss
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="empty" colSpan={7}>
                  Loading entries…
                </td>
              </tr>
            ) : positions.length === 0 ? (
              <tr>
                <td className="empty" colSpan={7}>
                  No entries yet. <Link to="/swing">Add one from Swing.</Link>
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td className="empty" colSpan={7}>
                  No entries match these filters.
                </td>
              </tr>
            ) : (
              visible.map((position) => {
                const pnl = profitLoss(position.entry_price, position.exit_price, position.qty);
                return (
                  <tr
                    key={position.id}
                    className="clickable"
                    tabIndex={0}
                    onClick={() => navigate(`/swing/${position.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        navigate(`/swing/${position.id}`);
                      }
                    }}
                  >
                    <td data-label="Entry date">{formatDate(position.entry_date)}</td>
                    <td data-label="Exit date">{position.exit_date ? formatDate(position.exit_date) : "—"}</td>
                    <td className="stock">{position.stock_name}</td>
                    <td className="num" data-label="Qty">{formatQty(position.qty)}</td>
                    <td className="num" data-label="Entry price">{formatInr(position.entry_price)}</td>
                    <td className="num" data-label="Exit price">
                      {position.exit_price == null ? "—" : formatInr(position.exit_price)}
                    </td>
                    <td
                      data-label="Profit/Loss"
                      className={pnl == null ? "num" : pnl > 0 ? "num pnl-up" : pnl < 0 ? "num pnl-down" : "num"}
                    >
                      {pnl == null ? "—" : formatPnl(pnl)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {hasClosedShown ? (
            <tfoot>
              <tr>
                <th scope="row">{filtersActive ? "Realized (filtered)" : "Realized"}</th>
                <td />
                <td />
                <td />
                <td />
                <td />
                <td className={shownRealized > 0 ? "num pnl-up" : shownRealized < 0 ? "num pnl-down" : "num"}>
                  {formatPnl(shownRealized)}
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>

      <p className="capital">Account capital - {profile ? formatCapital(runningCapital) : "…"}</p>
      {profile ? (
        <dl className="capital-stats">
          <div>
            <dt>Starting capital</dt>
            <dd>{formatInr(startCapital)}</dd>
          </div>
          <div>
            <dt>Growth</dt>
            <dd className={realized > 0 ? "pnl-up" : realized < 0 ? "pnl-down" : ""}>
              {formatPnl(realized)} <small>({growthPct >= 0 ? "+" : "−"}{Math.abs(growthPct).toFixed(1)}%)</small>
            </dd>
          </div>
          <div>
            <dt>Account tier</dt>
            <dd>{tier.name} <small>({tier.range})</small></dd>
          </div>
          <div>
            <dt>Capital used</dt>
            <dd>{formatInr(capitalUsed)}</dd>
          </div>
          <div>
            <dt>Capital unused</dt>
            <dd className={capitalUnused < 0 ? "pnl-down" : ""}>{formatInr(capitalUnused)}</dd>
          </div>
        </dl>
      ) : null}
    </Shell>
  );
}