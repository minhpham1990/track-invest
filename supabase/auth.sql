-- Chạy file này trong Supabase Dashboard > SQL Editor để bật yêu cầu đăng nhập.
-- Sau khi chạy, chỉ user đã đăng nhập (role authenticated) mới đọc/ghi được
-- dữ liệu đầu tư. Dữ liệu thị trường (nav_history, gold_prices) vẫn cho phép
-- anon để API cache giá hoạt động.

drop policy if exists "transactions full access" on public.transactions;
create policy "transactions authenticated access" on public.transactions
  for all to authenticated using (true) with check (true);

drop policy if exists "gold_transactions full access" on public.gold_transactions;
create policy "gold_transactions authenticated access" on public.gold_transactions
  for all to authenticated using (true) with check (true);

-- TUỲ CHỌN: chỉ cho đúng một email truy cập dữ liệu.
-- Nếu đã tắt "Allow new users to sign up" thì không bắt buộc.
-- Thay you@example.com bằng email đăng nhập của bạn rồi bỏ comment các dòng dưới:
-- drop policy if exists "transactions authenticated access" on public.transactions;
-- drop policy if exists "gold_transactions authenticated access" on public.gold_transactions;
-- create policy "transactions owner access" on public.transactions
--   for all to authenticated
--   using ((auth.jwt() ->> 'email') = 'you@example.com')
--   with check ((auth.jwt() ->> 'email') = 'you@example.com');
-- create policy "gold_transactions owner access" on public.gold_transactions
--   for all to authenticated
--   using ((auth.jwt() ->> 'email') = 'you@example.com')
--   with check ((auth.jwt() ->> 'email') = 'you@example.com');
-- drop policy if exists "savings_deposits authenticated access" on public.savings_deposits;
-- create policy "savings_deposits owner access" on public.savings_deposits
--   for all to authenticated
--   using ((auth.jwt() ->> 'email') = 'you@example.com')
--   with check ((auth.jwt() ->> 'email') = 'you@example.com');

