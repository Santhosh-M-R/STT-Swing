import { createContext } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Profile, SignUpInput } from "../types.ts";

export type AuthContextValue = {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  profileError: string | null;
  signIn: (whatsapp: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
