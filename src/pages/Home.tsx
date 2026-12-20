import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shell } from "../components/Shell.tsx";
import { useAuth } from "../context/useAuth.ts";
import { accountTier, formatCapital, formatDate, formatInr, formatPnl, formatQty, profitLoss } from "../lib/format.ts";
import { fetchPositions } from "../lib/positions.ts";
import type { Position } from "../types.ts";

export function Home() {
  const { profile, profileError } = useAuth();
  const navigate = useNavigate();
  const [positions, setPositions] = useState<Position[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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

  const realized = positions.reduce((sum, position) => {
    const pnl = profitLoss(position.entry_price, position.exit_price, position.qty);
    return sum + (pnl ?? 0);
  }, 0);
  const hasClosed = positions.some((position) => position.exit_price != null);
  
  const startCapital = profile?.capital ?? 0;
  const runningCapital = startCapital + realized;
  const capitalUsed = positions.reduce(
    (sum, p) => (p.exit_price == null ? sum + p.entry_price * p.qty : sum),
    0,
  );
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
            ) : (
              positions.map((position) => {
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
                    <td className="num" data-label="Exit price">{position.exit_price == null ? "—" : formatInr(position.exit_price)}</td>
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
          {hasClosed ? (
            <tfoot>
              <tr>
                <th scope="row">Realized</th>
                <td />
                <td />
                <td />
                <td />
                <td />
                <td className={realized > 0 ? "num pnl-up" : realized < 0 ? "num pnl-down" : "num"}>{formatPnl(realized)}</td>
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
