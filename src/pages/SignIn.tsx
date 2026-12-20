import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SetupBanner } from "../components/SetupBanner.tsx";
import { useAuth } from "../context/useAuth.ts";
import { normalizeWhatsapp } from "../lib/format.ts";

export function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [whatsapp, setWhatsapp] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ whatsapp?: string; password?: string; form?: string }>({});
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!normalizeWhatsapp(whatsapp)) next.whatsapp = "Enter a 10-digit WhatsApp number.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (next.whatsapp || next.password) return;

    setPending(true);
    try {
      await signIn(whatsapp, password);
      navigate("/", { replace: true });
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : "Could not sign in." });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stage">
      <main className="sheet sheet-auth">
        <p className="brand">STT Swing</p>
        <h1>Sign in</h1>
        <SetupBanner />
        <form className="stack" onSubmit={handleSubmit} noValidate>
          {errors.form ? (
            <p className="banner" role="alert">
              {errors.form}
            </p>
          ) : null}
          <label className="field">
            <span>WhatsApp number</span>
            <input
              className={errors.whatsapp ? "input invalid" : "input"}
              inputMode="tel"
              autoComplete="tel"
              placeholder="98765 43210"
              value={whatsapp}
              onChange={(event) => setWhatsapp(event.target.value)}
            />
            {errors.whatsapp ? <small>{errors.whatsapp}</small> : null}
          </label>
          <label className="field">
            <span>Password</span>
            <input
              className={errors.password ? "input invalid" : "input"}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password ? <small>{errors.password}</small> : null}
          </label>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="switch">
          New here? <Link to="/sign-up">Create an account</Link>
        </p>
      </main>
    </div>
  );
}
