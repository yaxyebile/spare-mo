# Macquul Spare Parts

A React and Vite spare-parts inventory, point-of-sale, purchasing and accounting app.

## Run

```bash
npm install
npm run dev
```

## Supabase setup

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`.
3. Restart Vite.

For starter data stored in Supabase, optionally run [`supabase/seed.sql`](supabase/seed.sql) after the schema. It uses **Macquul Spare Parts** as the demo business name. Demo sign-ins are `admin` / `admin123` and `seller1` / `seller123`. The seed file uses upserts, so rerunning it refreshes those demo rows.

The app reads its business records from Supabase and writes changes back to their section tables. It does not create demo records or use LocalStorage as a data source. The SQL migrates other records from the previous Supabase state row, removes its known sample records and deletes the old row. If no administrator record exists, the login page explains that the `sparee_users` table needs one.

The login reads accounts from `sparee_users`. If no administrator exists yet, add your own account in the SQL Editor:

```sql
insert into public.sparee_users (id, data)
values (
  'admin-1',
  jsonb_build_object(
    'id', 'admin-1',
    'name', 'Your Admin Name',
    'email', 'admin@example.com',
    'username', 'admin',
    'password', 'replace-with-your-password',
    'role', 'ADMIN',
    'locationId', null
  )
);
```

## Security

The current app login stores passwords in the `sparee_users` JSONB data and the included RLS policies allow public browser access. This is suitable only for a private prototype. Before adding real business or customer data, replace the login with Supabase Auth and configure role-aware Row Level Security. Never put a service-role key in a `VITE_` variable.
