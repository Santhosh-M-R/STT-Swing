import type { ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.ts";

export function Shell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { signOut, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const onSwing = location.pathname.startsWith("/swing");

  async function logout() {
    await signOut();
    navigate("/sign-in", { replace: true });
  }

  return (
    <div className="stage">
      <main className={`sheet ${wide ? "sheet-home" : "sheet-swing"}`}>
        <header className="topbar">
          <p className="who">{profile?.name}</p>
          <nav className="tabs" aria-label="Sections">
            <NavLink to="/" end className={({ isActive }) => `tab${isActive ? " active" : ""}`}>
              Home
            </NavLink>
            <NavLink to="/swing" className={({ isActive }) => `tab${isActive || onSwing ? " active" : ""}`}>
              Swing
            </NavLink>
          </nav>
          <button type="button" className="icon-button" aria-label="Log out" title="Log out" onClick={() => void logout()}>
            <LogoutIcon />
          </button>
        </header>
        {children}
      </main>
    </div>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="12" r="9.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="9.4" r="2.15" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.7 17.4c.85-2.05 2.4-3.1 4.3-3.1s3.45 1.05 4.3 3.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
