import { useAuth } from "../context/useAuth.ts";

export function SetupBanner() {
  const { configured } = useAuth();
  if (configured) return null;

  return (
    <div className="banner" role="status">
      <p>Connect Supabase before accounts will work.</p>
      <ol>
        <li>Create a project at supabase.com.</li>
        <li>
          Open the SQL editor and run <code>supabase/schema.sql</code>.
        </li>
        <li>
          In Project Settings → API, copy the project URL and anon key into <code>.env</code>. Use <code>.env.example</code> as the template.
        </li>
        <li>
          Add <code>http://localhost:5173</code> under Authentication → URL configuration, then restart <code>npm run dev</code>.
        </li>
      </ol>
    </div>
  );
}
