export type Role = "user" | "admin";

export type Profile = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  capital: number;
  role: Role;
};

export type Position = {
  id: string;
  entry_date: string;
  stock_name: string;
  qty: number;
  entry_price: number;
  exit_price: number | null;
  exit_date?: string | null;
};

export type SignUpInput = {
  name: string;
  mail: string;
  capital: number;
  whatsapp: string;
  password: string;
};