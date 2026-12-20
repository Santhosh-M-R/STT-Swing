import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { MIN_SIGNUP_CAPITAL, normalizeWhatsapp } from "../lib/format.ts";
import { requireSupabase, supabase } from "../lib/supabase.ts";
import type { Profile } from "../types.ts";
import { AuthContext, type AuthContextValue } from "./auth-context.ts";

type ProfileRow = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  capital: number | string;
  role: "user" | "admin";      // ← add
};


function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    whatsapp: row.whatsapp,
    capital: Number(row.capital),
    role: row.role,            // ← add
  };
}
function missingLookup(error: { code?: string; message?: string }) {
  return error.code === "PGRST202" || /email_for_whatsapp|whatsapp_taken|schema cache/i.test(error.message ?? "");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const sessionId = session?.user.id ?? null;
  const [profileSessionId, setProfileSessionId] = useState<string | null>(sessionId);

  if (profileSessionId !== sessionId) {
    setProfileSessionId(sessionId);
    setProfile(null);
    setProfileError(null);
  }

  useEffect(() => {
    if (!supabase) return;

    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });

    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;

    let cancelled = false;
    const userId = session.user.id;

    async function loadProfile() {
      const client = requireSupabase();
      const { data, error } = await client
        .from("profiles")
        .select("id, name, email, whatsapp, capital, role")
        .eq("id", userId)
        .maybeSingle();

      if (cancelled) return;
      if (error) {
        setProfileError(error.message);
        setProfile(null);
        return;
      }

      if (data) {
        setProfile(mapProfile(data as ProfileRow));
        setProfileError(null);
        return;
      }

      const meta = session?.user.user_metadata ?? {};
      const whatsapp = String(meta.whatsapp ?? "");
      const capital = Number(meta.capital);
      if (!whatsapp || !Number.isFinite(capital)) {
        setProfile(null);
        setProfileError("Your profile is missing. Run supabase/schema.sql in the Supabase SQL editor.");
        return;
      }

      const { error: insertError } = await client.from("profiles").insert({
        id: userId,
        name: String(meta.name ?? ""),
        email: String(meta.mail ?? session?.user.email ?? ""),
        whatsapp,
        capital,
      });

      if (cancelled) return;
      if (insertError) {
        setProfileError(insertError.message);
        return;
      }

      const { data: created, error: reloadError } = await client
        .from("profiles")
        .select("id, name, email, whatsapp, capital")
        .eq("id", userId)
        .maybeSingle();

      if (cancelled) return;
      if (reloadError || !created) {
        setProfileError(reloadError?.message ?? "Could not load your profile.");
        return;
      }
      setProfile(mapProfile(created as ProfileRow));
      setProfileError(null);
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [session]);

  const value = useMemo<AuthContextValue>(() => {
    return {
      configured: Boolean(supabase),
      loading,
      session,
      profile,
      profileError,
      async signIn(whatsapp, password) {
        const client = requireSupabase();
        const phone = normalizeWhatsapp(whatsapp);
        if (!phone) throw new Error("Enter a 10-digit WhatsApp number.");

        const { data: email, error } = await client.rpc("email_for_whatsapp", { phone });
        if (error) {
          if (missingLookup(error)) {
            throw new Error("The database lookup is missing. Run supabase/schema.sql in the Supabase SQL editor, then try again.");
          }
          throw new Error(error.message);
        }
        if (!email) throw new Error("No account found for this WhatsApp number.");

        const { error: signError } = await client.auth.signInWithPassword({
          email: String(email),
          password,
        });
        if (signError) {
          if (/invalid login credentials/i.test(signError.message)) {
            throw new Error("That password does not match this WhatsApp number.");
          }
          if (/email not confirmed/i.test(signError.message)) {
            throw new Error("Confirm the mail from Supabase, then sign in.");
          }
          throw new Error(signError.message);
        }
      },
      async signUp(input) {
        const client = requireSupabase();
        const phone = normalizeWhatsapp(input.whatsapp);
        if (!phone) throw new Error("Enter a 10-digit WhatsApp number.");

        if (!Number.isFinite(input.capital) || input.capital < MIN_SIGNUP_CAPITAL) {
          throw new Error("Starting capital must be at least ₹20,000.");
        }

        const { data: taken, error: takenError } = await client.rpc("whatsapp_taken", { phone });
        if (takenError && missingLookup(takenError)) {
          throw new Error("The database lookup is missing. Run supabase/schema.sql in the Supabase SQL editor, then try again.");
        }
        if (!takenError && taken) {
          throw new Error("This WhatsApp number is already registered. Sign in instead.");
        }

        const mail = input.mail.trim().toLowerCase();
        const { data, error } = await client.auth.signUp({
          email: mail,
          password: input.password,
          options: {
            emailRedirectTo: window.location.origin + import.meta.env.BASE_URL,
            data: {
              name: input.name.trim(),
              mail,
              whatsapp: phone,
              capital: String(input.capital),
            },
          },
        });

        if (error) {
          if (/already registered/i.test(error.message)) {
            throw new Error("This mail id is already registered. Sign in with your WhatsApp number.");
          }
          if (/database error saving new user/i.test(error.message)) {
            throw new Error("Could not save the account. Run supabase/schema.sql in the Supabase SQL editor, then try again.");
          }
          throw new Error(error.message);
        }

        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          throw new Error("This mail id is already registered. Sign in with your WhatsApp number.");
        }

        return { needsConfirmation: !data.session };
      },
      async signOut() {
        const client = requireSupabase();
        const { error } = await client.auth.signOut();
        if (error) throw new Error(error.message);
      },
    };
  }, [loading, profile, profileError, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
