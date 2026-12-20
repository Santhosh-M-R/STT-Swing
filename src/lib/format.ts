const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function normalizeWhatsapp(input: string) {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return digits;
}

export function parseCapital(input: string) {
  const cleaned = input.trim().replace(/[₹,\s]/g, "").toLowerCase();
  const match = cleaned.match(/^(\d+(?:\.\d+)?)(k|l|cr)?$/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  const multiplier = match[2] === "k" ? 1_000 : match[2] === "l" ? 100_000 : match[2] === "cr" ? 10_000_000 : 1;
  const amount = Math.round(value * multiplier * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

export function parsePositive(input: string) {
  const value = Number(input.trim().replace(/,/g, ""));
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

export function parseExit(input: string) {
  if (input.trim() === "") return null;
  const value = Number(input.trim().replace(/,/g, ""));
  if (!Number.isFinite(value) || value < 0) return undefined;
  return value;
}

export function formatDate(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-");
  const monthIndex = Number(month) - 1;
  if (!year || !day || monthIndex < 0 || monthIndex > 11) return iso;
  return `${Number(day)} ${MONTHS[monthIndex]} ${year}`;
}

export function formatQty(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 }).format(value);
}

export function formatInr(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPnl(value: number) {
  const formatted = formatInr(Math.abs(value));
  if (value > 0) return `+${formatted}`;
  if (value < 0) return `−${formatted}`;
  return formatted;
}

export function formatCapital(value: number) {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const compact = (amount: number, suffix: string) => {
    const rounded = Math.round(amount * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return `${sign}${text}${suffix}`;
  };
  if (abs >= 10_000_000) return compact(abs / 10_000_000, "Cr");
  if (abs >= 100_000) return compact(abs / 100_000, "L");
  if (abs >= 1_000) return compact(abs / 1_000, "k");
  return `${sign}${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(abs)}`;
}

export function profitLoss(entry: number, exit: number | null, qty: number) {
  if (exit == null) return null;
  return (exit - entry) * qty;
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function accountTier(capital: number) {
  if (capital >= 70_000) return { name: "Tier 1", range: "70k+" };
  if (capital >= 40_000) return { name: "Tier 2", range: "40k – 70k" };
  if (capital >= 20_000) return { name: "Tier 3", range: "20k – 40k" };
  return { name: "Below Tier 3", range: "under 20k" };
}

export const MIN_SIGNUP_CAPITAL = 20_000;