# STT Swing

A small swing-trading ledger. Sign up with your mail id, capital, and WhatsApp number, then sign in with that WhatsApp number. Home lists every position. Swing adds a trade or edits one, including the exit price.

Profit and loss is `(exit price − entry price) × qty` once an exit price is set.

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/schema.sql`.
3. In **Project Settings → API**, copy the project URL and the anon public key.
4. Copy `.env.example` to `.env` and paste those values.
5. In **Authentication → URL configuration**, set the site URL to `http://localhost:5173` and add the same address as a redirect URL.
6. Start the app:

```bash
npm install
npm run dev
```

Email confirmation can stay on. After you confirm the mail, sign in with your WhatsApp number and password.

## Scripts

- `npm run dev` — local app
- `npm run build` — typecheck and production build
- `npm run lint` — oxlint
