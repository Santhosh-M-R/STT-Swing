import { inr, pl, type AdminPosition } from "./adminApi.ts";

type Props = {
  rows: AdminPosition[];
  names?: Record<string, string>;
  onEdit: (p: AdminPosition) => void;
  onDelete: (p: AdminPosition) => void;
};

export function PositionsTable({ rows, names, onEdit, onDelete }: Props) {
  if (!rows.length) return <p className="adm-note">No entries found.</p>;
  return (
    <div className="adm-scroll">
      <table>
        <thead>
          <tr>
            <th>Entry date</th>
            <th>Exit date</th>
            {names && <th>User</th>}
            <th>Stock</th>
            <th>Qty</th>
            <th>Entry</th>
            <th>Exit</th>
            <th>Profit/Loss</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const v = pl(p);
            return (
              <tr key={p.id}>
                <td>{p.entry_date}</td>
                <td>{p.exit_date ?? "—"}</td>
                {names && <td>{names[p.user_id] ?? "—"}</td>}
                <td>{p.stock_name}</td>
                <td>{p.qty}</td>
                <td>{inr(p.entry_price)}</td>
                <td>{p.exit_price == null ? <em>open</em> : inr(p.exit_price)}</td>
                <td className={v == null ? "" : v >= 0 ? "gain" : "loss"}>{inr(v)}</td>
                <td className="adm-actions">
                  <button onClick={() => onEdit(p)}>Edit</button>
                  <button className="danger" onClick={() => onDelete(p)}>
                    Delete
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}