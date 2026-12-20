import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { GuestOnly, RequireAdmin, RequireAuth, RoleRedirect } from "./components/Guards.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";
import { AdminDashboard } from "./admin/AdminDashboard.tsx";
import { AdminLayout } from "./admin/AdminLayout.tsx";
import { AdminSwing } from "./admin/AdminSwing.tsx";
import { AdminUserDetail } from "./admin/AdminUserDetail.tsx";
import { Home } from "./pages/Home.tsx";
import { SignIn } from "./pages/SignIn.tsx";
import { SignUp } from "./pages/SignUp.tsx";
import { Swing } from "./pages/Swing.tsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route
            path="/sign-in"
            element={
              <GuestOnly>
                <SignIn />
              </GuestOnly>
            }
          />
          <Route
            path="/sign-up"
            element={
              <GuestOnly>
                <SignUp />
              </GuestOnly>
            }
          />
          <Route
            path="/"
            element={
              <RequireAuth>
                <RoleRedirect>
                  <Home />
                </RoleRedirect>
              </RequireAuth>
            }
          />
          <Route
            path="/swing"
            element={
              <RequireAuth>
                <Swing />
              </RequireAuth>
            }
          />
          <Route
            path="/swing/:id"
            element={
              <RequireAuth>
                <Swing />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users/:id" element={<AdminUserDetail />} />
            <Route path="swing" element={<AdminSwing />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
