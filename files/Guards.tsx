import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.ts";

export function Splash() {
  return (
    <div className="stage">
      <p className="splash">Opening your ledger…</p>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <Splash />;
  if (!session) return <Navigate to="/sign-in" replace />;
  return children;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <Splash />;
  if (session) return <Navigate to="/" replace />;
  return children;
}

// Wrap the user Home route: admins are sent to /admin, everyone else sees Home.
export function RoleRedirect({ children }: { children: ReactNode }) {
  const { profile, profileError } = useAuth();
  if (!profile && !profileError) return <Splash />;
  if (profile?.role === "admin") return <Navigate to="/admin" replace />;
  return children;
}

// Admin-only pages. The database policies are the real protection; this keeps the UI tidy.
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, loading, profile, profileError } = useAuth();
  if (loading) return <Splash />;
  if (!session) return <Navigate to="/sign-in" replace />;
  if (!profile && !profileError) return <Splash />;
  if (profile?.role !== "admin") return <Navigate to="/" replace />;
  return children;
}
