-- Macquul Spare Parts tables. Each app section has its own table; each row keeps the
-- complete record as JSONB so the current React repository can round-trip it.
-- This policy matches the current client-side login. Replace it with Supabase Auth
-- and role-aware RLS before storing real customer or financial data.

create table if not exists public.sparee_users (id text primary key, data jsonb not null);
create table if not exists public.sparee_locations (id text primary key, data jsonb not null);
create table if not exists public.sparee_products (id text primary key, data jsonb not null);
create table if not exists public.sparee_categories (id text primary key, data jsonb not null);
create table if not exists public.sparee_brands (id text primary key, data jsonb not null);
create table if not exists public.sparee_customers (id text primary key, data jsonb not null);
create table if not exists public.sparee_stock (id text primary key, data jsonb not null);
create table if not exists public.sparee_sales (id text primary key, data jsonb not null);
create table if not exists public.sparee_purchases (id text primary key, data jsonb not null);
create table if not exists public.sparee_transfers (id text primary key, data jsonb not null);
create table if not exists public.sparee_loans (id text primary key, data jsonb not null);
create table if not exists public.sparee_loan_payments (id text primary key, data jsonb not null);
create table if not exists public.sparee_customer_balance_payments (id text primary key, data jsonb not null);
create table if not exists public.sparee_accounts (id text primary key, data jsonb not null);
create table if not exists public.sparee_expenses (id text primary key, data jsonb not null);
create table if not exists public.sparee_journal_entries (id text primary key, data jsonb not null);
create table if not exists public.sparee_stock_movements (id text primary key, data jsonb not null);
create table if not exists public.sparee_activity_logs (id text primary key, data jsonb not null);
create table if not exists public.sparee_settings (id text primary key check (id = 'main'), data jsonb not null);

-- Migrate user-entered records from the previous Supabase JSONB row if present.
-- Known demo IDs are removed below, while any other records are preserved.
do $$
declare
  legacy_state jsonb;
  collection record;
begin
  if to_regclass('public.sparee_app_state') is null then
    return;
  end if;

  execute 'select data from public.sparee_app_state where id = $1 limit 1'
    into legacy_state using 'main';
  if legacy_state is null then
    return;
  end if;

  for collection in
    select * from (values
      ('users', 'sparee_users'),
      ('locations', 'sparee_locations'),
      ('products', 'sparee_products'),
      ('categories', 'sparee_categories'),
      ('brands', 'sparee_brands'),
      ('customers', 'sparee_customers'),
      ('sales', 'sparee_sales'),
      ('purchases', 'sparee_purchases'),
      ('transfers', 'sparee_transfers'),
      ('loans', 'sparee_loans'),
      ('loanPayments', 'sparee_loan_payments'),
      ('customerBalancePayments', 'sparee_customer_balance_payments'),
      ('accounts', 'sparee_accounts'),
      ('expenses', 'sparee_expenses'),
      ('journal', 'sparee_journal_entries'),
      ('movements', 'sparee_stock_movements'),
      ('logs', 'sparee_activity_logs')
    ) as sections(state_key, table_name)
  loop
    execute format(
      'insert into public.%I (id, data)
       select item->>''id'', item
       from jsonb_array_elements(coalesce($1 -> %L, ''[]''::jsonb)) as records(item)
       where item ? ''id''
       on conflict (id) do nothing',
      collection.table_name,
      collection.state_key
    ) using legacy_state;
  end loop;

  insert into public.sparee_stock (id, data)
  select (item->>'locationId') || ':' || (item->>'productId'), item
  from jsonb_array_elements(coalesce(legacy_state->'stock', '[]'::jsonb)) as records(item)
  on conflict (id) do nothing;

  insert into public.sparee_settings (id, data)
  select 'main', legacy_state->'settings'
  where legacy_state ? 'settings'
  on conflict (id) do nothing;

  execute 'delete from public.sparee_app_state where id = $1' using 'main';
end $$;

-- Remove the known sample rows if an earlier version already uploaded them.
delete from public.sparee_users where id in ('user-admin', 'user-seller-1', 'user-seller-2', 'user-seller-3');
delete from public.sparee_locations where id in ('wh-1', 'wh-2', 'wh-3', 'shop-1');
delete from public.sparee_products where id in (
  'prod-1', 'prod-2', 'prod-3', 'prod-4', 'prod-5', 'prod-6', 'prod-7', 'prod-8', 'prod-9', 'prod-10',
  'prod-11', 'prod-12', 'prod-13', 'prod-14', 'prod-15', 'prod-16', 'prod-17', 'prod-18', 'prod-19', 'prod-20'
);
delete from public.sparee_categories where id in ('cat-1', 'cat-2', 'cat-3', 'cat-4', 'cat-5', 'cat-6');
delete from public.sparee_brands where id in ('brand-1', 'brand-2', 'brand-3', 'brand-4');
delete from public.sparee_customers where id in ('cus-1', 'cus-2', 'cus-3');
delete from public.sparee_stock where id ~ '^(wh-[123]|shop-1):prod-[0-9]+$';
delete from public.sparee_sales where id in ('sale-1', 'sale-2');
delete from public.sparee_purchases where id = 'pur-1';
delete from public.sparee_transfers where id = 'tr-1';
delete from public.sparee_loans where id = 'loan-1';
delete from public.sparee_loan_payments where id in ('loan-payment-1', 'loan-payment-2');
delete from public.sparee_customer_balance_payments where id = 'balance-payment-1';
delete from public.sparee_expenses where id = 'exp-1';
delete from public.sparee_journal_entries where id = 'jnl-1';
delete from public.sparee_stock_movements where id = 'mov-1';
delete from public.sparee_activity_logs where data->>'action' = 'Demo data initialized';
delete from public.sparee_settings where id = 'main' and data->>'businessName' in ('Sparee MO Parts', 'Macquul Spare Parts');

-- Enable prototype browser access on every section table.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'sparee_users', 'sparee_locations', 'sparee_products', 'sparee_categories',
    'sparee_brands', 'sparee_customers', 'sparee_stock', 'sparee_sales',
    'sparee_purchases', 'sparee_transfers', 'sparee_loans', 'sparee_loan_payments',
    'sparee_customer_balance_payments', 'sparee_accounts', 'sparee_expenses',
    'sparee_journal_entries', 'sparee_stock_movements', 'sparee_activity_logs',
    'sparee_settings'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists "prototype app access" on public.%I', table_name);
    execute format(
      'create policy "prototype app access" on public.%I
       for all to anon, authenticated using (true) with check (true)',
      table_name
    );
    execute format(
      'grant select, insert, update, delete on table public.%I to anon, authenticated',
      table_name
    );
  end loop;
end $$;
