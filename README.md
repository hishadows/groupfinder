# GroupFinder

Public directory of community WhatsApp groups (rides, housing, jobs, students, …), filterable by category, country and city. Anyone can browse and tap **Join** to open the invite link.

- **Stack:** Next.js (App Router) on Vercel, data from Supabase project "Data Extract n8n".
- **Data:** `public.public_groups` view → `public.whatsapp_groups` (non-spam rows, safe columns only). Page is regenerated every 10 minutes (ISR).
- **Tagging:** a Postgres trigger (`whatsapp_groups_autotag` → `classify_group_text()`) fills `category`, `categories`, `city`, `cities`, `region`, `country`, `countries` and `is_spam` from the group name/description on every insert/update, so groups saved by the n8n workflow are tagged automatically.
  - Fix a wrong tag by hand: update the columns and set `tags_locked = true` so the trigger leaves that row alone.
  - Improve the rules: edit `classify_group_text()` and run `update whatsapp_groups set group_name = group_name where not tags_locked;`.
- **Security:** the browser only uses the publishable key. `anon` can read just the view's columns of non-spam rows (RLS select policy + column grants); everything else in the database stays private.

## Local dev

```bash
npm install
npm run dev
```

Optional env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (defaults point at the live project).

See [ROADMAP.md](ROADMAP.md) for adding Facebook / Telegram groups.
