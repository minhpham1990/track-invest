-- Chạy file này trong Supabase Dashboard > SQL Editor.
-- App dùng anon key ở phía client nên bật RLS kèm policy "single-user".
-- Nếu triển khai công khai, hãy bật Supabase Auth và thay policy theo user_id.

create table if not exists public.funds (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text,
  product_id integer,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  fund_code text not null default 'MBVF' references public.funds (code) on update cascade,
  trade_date date not null,
  amount numeric(18, 2) not null check (amount > 0),
  nav numeric(18, 4) not null check (nav > 0),
  units numeric(24, 8) not null check (units > 0),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.nav_history (
  product_id integer not null,
  nav_date date not null,
  nav numeric(18, 4) not null,
  primary key (product_id, nav_date)
);

create index if not exists transactions_fund_date_idx
  on public.transactions (fund_code, trade_date);

alter table public.funds enable row level security;
alter table public.transactions enable row level security;
alter table public.nav_history enable row level security;

drop policy if exists "funds full access" on public.funds;
create policy "funds full access" on public.funds
  for all to anon using (true) with check (true);

drop policy if exists "transactions full access" on public.transactions;
create policy "transactions full access" on public.transactions
  for all to anon using (true) with check (true);

drop policy if exists "nav_history full access" on public.nav_history;
create policy "nav_history full access" on public.nav_history
  for all to anon using (true) with check (true);

insert into public.funds (code, name, product_id)
values
  ('MBVF', 'QUỸ ĐẦU TƯ GIÁ TRỊ MB CAPITAL', 47),
  ('VNDBF', 'QUỸ ĐẦU TƯ TRÁI PHIẾU VND', 37),
  ('VESAF', 'QUỸ ĐẦU TƯ CỔ PHIẾU TĂNG TRƯỞNG CHIẾN LƯỢC VINACAPITAL', 23),
  ('VMEEF', 'QUỸ ĐẦU TƯ CỔ PHIẾU KINH TẾ HIỆN ĐẠI VINACAPITAL', 68)
on conflict (code) do update
  set name = excluded.name,
      product_id = excluded.product_id;
