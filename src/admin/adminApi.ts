import { requireSupabase } from "../lib/supabase.ts";
import type { Position, Profile } from "../types.ts";

export type AdminPosition = Position & { user_id: string };

export type UserSummary = {
  user_id: string;
  name: string;
  email: string;
  whatsapp: string;
  capital: number;
  total_trades: number;
  open_trades: number;
  realized_pl: number;
  current_capital: number;
  capital_used: number;
  capital_unused: number;
};

export type AuditRow = {
  id: number;
  admin_id: string;
  user_id: string | null;
  entry_id: string | null;
  table_name: string;
  action: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
};

export type PositionFilters = {
  userId?: string;
  stock?: string;
  status?: "all" | "open" | "closed";
  from?: string;
  to?: string;
};

export type PositionPatch = {
  entry_date: string;
  stock_name: string;
  qty: number;
  entry_price: number;
  exit_price: number | null;
  exit_date: string | null;
};

export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function pl(p: Position): number | null {
  return p.exit_price == null ? null : (p.exit_price - p.entry_price) * p.qty;
}

export function inr(n: number | null): string {
  return n == null ? "—" : "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function toPosition(r: Record<string, unknown>): AdminPosition {
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    entry_date: String(r.entry_date),
    stock_name: String(r.stock_name),
    qty: Number(r.qty),
    entry_price: Number(r.entry_price),
    exit_price: r.exit_price == null ? null : Number(r.exit_price),
    exit_date: r.exit_date == null ? null : String(r.exit_date),
  };
}

export async function fetchSummary(): Promise<UserSummary[]> {
  const { data, error } = await requireSupabase().rpc("admin_user_summary");
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    user_id: String(r.user_id),
    name: String(r.name),
    email: String(r.email),
    whatsapp: String(r.whatsapp),
    capital: Number(r.capital),
    total_trades: Number(r.total_trades),
    open_trades: Number(r.open_trades),
    realized_pl: Number(r.realized_pl),
    current_capital: Number(r.current_capital),
    capital_used: Number(r.capital_used),
    capital_unused: Number(r.capital_unused),
  }));
}

export async function fetchProfiles(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await requireSupabase().from("profiles").select("id, name").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; name: string }[];
}

export async function fetchProfile(id: string): Promise<Profile> {
  const { data, error } = await requireSupabase()
    .from("profiles")
    .select("id, name, email, whatsapp, capital, role")
    .eq("id", id)
    .single();
  if (error) throw new Error(error.message);
  return { ...(data as Profile), capital: Number((data as Profile).capital) };
}

export async function fetchPositions(f: PositionFilters = {}): Promise<AdminPosition[]> {
  let q = requireSupabase()
    .from("positions")
    .select("id, user_id, entry_date, exit_date, stock_name, qty, entry_price, exit_price")
    .order("entry_date", { ascending: false })
    .limit(500);
  if (f.userId) q = q.eq("user_id", f.userId);
  if (f.stock) q = q.ilike("stock_name", `%${f.stock}%`);
  if (f.status === "open") q = q.is("exit_price", null);
  if (f.status === "closed") q = q.not("exit_price", "is", null);
  if (f.from) q = q.gte("entry_date", f.from);
  if (f.to) q = q.lte("entry_date", f.to);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map(toPosition);
}

export async function updatePosition(id: string, patch: PositionPatch): Promise<void> {
  const { error } = await requireSupabase().from("positions").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deletePosition(id: string): Promise<void> {
  const { error } = await requireSupabase().from("positions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// Email is deliberately not editable: sign-in looks it up from the WhatsApp number.
export async function updateProfile(
  id: string,
  patch: { name: string; whatsapp: string; capital: number },
): Promise<void> {
  const { error } = await requireSupabase().from("profiles").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function fetchAudit(userId: string): Promise<AuditRow[]> {
  const { data, error } = await requireSupabase()
    .from("audit_log")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []) as AuditRow[];
}