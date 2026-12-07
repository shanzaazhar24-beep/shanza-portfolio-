# Supabase

`migrations/` holds the database schema. Each file runs once, in name order.

| File | Creates |
|---|---|
| `20261207000000_inquiries.sql` | `inquiries` table, `admin_users` table, `is_admin()` helper, Row Level Security policies and column privileges |

Apply it with **SQL Editor → Run** in the Supabase dashboard, or with the Supabase CLI
(`supabase link` then `supabase db push`). The script can be run again safely.

Who can do what:

| | Add inquiry | Read | Change status / notes | Delete |
|---|---|---|---|---|
| Visitor (publishable key) | ✅ (form columns only; status is always `new`) | ❌ | ❌ | ❌ |
| Signed-in user not in `admin_users` | ✅ | ❌ | ❌ | ❌ |
| Admin (in `admin_users`) | ✅ | ✅ | ✅ | ✅ |
| Vercel function (secret key) | ✅ (server-side only) | — | — | — |

The column names match the form payload in `assets/js/inquiry-form.js` (`data()`), and
`tests/specs/backend.spec.js` checks that they stay in step.

Full setup, including creating your admin login: [`docs/SETUP.md`](../docs/SETUP.md).
