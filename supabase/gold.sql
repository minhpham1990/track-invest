-- Chạy file này trong Supabase Dashboard > SQL Editor để bật tính năng theo dõi vàng.

create table if not exists public.gold_transactions (
  id uuid primary key default gen_random_uuid(),
  gold_code text not null,
  trade_date date not null,
  amount numeric(18, 2) not null check (amount > 0),
  price numeric(18, 2) not null check (price > 0),
  quantity numeric(24, 8) not null check (quantity > 0),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.gold_prices (
  gold_code text not null,
  price_date date not null,
  buy_price numeric(18, 2) not null,
  sell_price numeric(18, 2) not null,
  primary key (gold_code, price_date)
);

create index if not exists gold_transactions_code_date_idx
  on public.gold_transactions (gold_code, trade_date);

alter table public.gold_transactions enable row level security;
alter table public.gold_prices enable row level security;

drop policy if exists "gold_transactions full access" on public.gold_transactions;
create policy "gold_transactions full access" on public.gold_transactions
  for all to anon using (true) with check (true);

drop policy if exists "gold_prices full access" on public.gold_prices;
create policy "gold_prices full access" on public.gold_prices
  for all to anon using (true) with check (true);
