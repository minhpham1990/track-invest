-- Chạy file này trong Supabase Dashboard > SQL Editor để bật tính năng sổ tiết kiệm.

create table if not exists public.savings_deposits (
  id uuid primary key default gen_random_uuid(),
  bank_name text not null,
  principal numeric(18, 2) not null check (principal > 0),
  interest_rate numeric(8, 4) not null check (interest_rate >= 0),
  term_months integer not null check (term_months > 0),
  start_date date not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists savings_deposits_start_date_idx
  on public.savings_deposits (start_date);

alter table public.savings_deposits enable row level security;

drop policy if exists "savings_deposits full access" on public.savings_deposits;
drop policy if exists "savings_deposits authenticated access" on public.savings_deposits;
create policy "savings_deposits authenticated access" on public.savings_deposits
  for all to authenticated using (true) with check (true);
