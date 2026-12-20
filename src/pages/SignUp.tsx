import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { SetupBanner } from "../components/SetupBanner.tsx";
import { useAuth } from "../context/useAuth.ts";
import { isEmail, normalizeWhatsapp, parseCapital } from "../lib/format.ts";

export function SignUp() {
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [mail, setMail] = useState("");
  const [capital, setCapital] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    const parsedCapital = parseCapital(capital);
    if (name.trim().length < 2) next.name = "Enter your name.";
    if (!isEmail(mail)) next.mail = "Enter a valid mail id.";
    if (parsedCapital == null) next.capital = "Enter capital as a number, like 20000 or 20k.";
    if (!normalizeWhatsapp(whatsapp)) next.whatsapp = "Enter a 10-digit WhatsApp number.";
    if (password.length < 6) next.password = "Use at least 6 characters.";
    setErrors(next);
    setNotice("");
    if (Object.keys(next).length || parsedCapital == null) return;

    setPending(true);
    try {
      const result = await signUp({
        name,
        mail,
        capital: parsedCapital,
        whatsapp,
        password,
      });
      if (result.needsConfirmation) {
        setNotice("Account created. Confirm the mail Supabase sent you, then sign in with your WhatsApp number.");
      }
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : "Could not create the account." });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stage">
      <main className="sheet sheet-auth">
        <p className="brand">STT Swing</p>
        <h1>Sign up</h1>
        <SetupBanner />
        <form className="stack" onSubmit={handleSubmit} noValidate>
          {errors.form ? (
            <p className="banner" role="alert">
              {errors.form}
            </p>
          ) : null}
          {notice ? (
            <p className="banner ok" role="status">
              {notice}
            </p>
          ) : null}
          <label className="field">
            <span>Name</span>
            <input className={errors.name ? "input invalid" : "input"} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
            {errors.name ? <small>{errors.name}</small> : null}
          </label>
          <label className="field">
            <span>Mail id</span>
            <input
              className={errors.mail ? "input invalid" : "input"}
              type="email"
              autoComplete="email"
              value={mail}
              onChange={(event) => setMail(event.target.value)}
            />
            {errors.mail ? <small>{errors.mail}</small> : null}
          </label>
          <label className="field">
            <span>Capital</span>
            <input
              className={errors.capital ? "input invalid" : "input"}
              inputMode="decimal"
              placeholder="20000 or 20k"
              value={capital}
              onChange={(event) => setCapital(event.target.value)}
            />
            {errors.capital ? <small>{errors.capital}</small> : null}
          </label>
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
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password ? <small>{errors.password}</small> : null}
          </label>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="switch">
          Already have an account? <Link to="/sign-in">Sign in</Link>
        </p>
      </main>
    </div>
  );
}
