import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth.ts";
import "./admin.css";

export function AdminLayout() {
  const { signOut } = useAuth();
  return (
    <div className="adm">
      <header className="adm-head">
        <strong>Admin</strong>
        <nav>
          <NavLink to="/admin" end>
            Dashboard
          </NavLink>
          <NavLink to="/admin/swing">Swing</NavLink>
          <button onClick={() => void signOut()}>Logout</button>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
