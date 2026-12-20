import type { Position } from "../types.ts";
import { requireSupabase } from "./supabase.ts";

type PositionRow = {
  id: string;
  entry_date: string;
  exit_date: string | null;          // ← add
  stock_name: string;
  qty: number | string;
  entry_price: number | string;
  exit_price: number | string | null;
};

function mapPosition(row: PositionRow): Position {
  return {
    id: row.id,
    entry_date: row.entry_date,
    exit_date: row.exit_date,        // ← add
    stock_name: row.stock_name,
    qty: Number(row.qty),
    entry_price: Number(row.entry_price),
    exit_price: row.exit_price == null ? null : Number(row.exit_price),
  };
}

export async function fetchPositions() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("positions")
    .select("id, entry_date, exit_date, stock_name, qty, entry_price, exit_price")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as PositionRow[]).map(mapPosition);
}
