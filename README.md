# FundTrack

Webapp ghi lại từng lần đầu tư **chứng chỉ quỹ**, **vàng** và **sổ tiết kiệm**, tính lãi/lỗ theo NAV thực tế của quỹ mở trên [Fmarket](https://fmarket.vn) và giá vàng từ [vang.today](https://www.vang.today). Quỹ hỗ trợ sẵn: **MBVF**, **VNDBF**, **VESAF**, **VMEEF**. Loại vàng: **DOHCML**, **SJ9999**.

## Tính năng

- Tab **Tổng quan**: tổng tài sản quỹ + vàng + sổ tiết kiệm, tổng lãi/lỗ, phân bổ, biểu đồ hiệu suất theo từng danh mục và bảng vị thế chi tiết.
- **Đăng nhập** bằng Supabase Auth; dữ liệu giao dịch chỉ đọc/ghi khi đã đăng nhập.
- Tab **Chứng chỉ quỹ** / **Vàng** / **Sổ tiết kiệm**, lựa chọn được lưu lại cho lần mở sau.
- Tab **Sổ tiết kiệm**: lãi đơn trả cuối kỳ (`gốc × lãi suất/năm × số ngày gửi / 365`), tự tính ngày đáo hạn (clamp ngày cuối tháng), lãi cộng dồn cập nhật theo ngày và trạng thái đang gửi / đáo hạn hôm nay / đã đáo hạn.
- Chọn quỹ đang theo dõi (MBVF / VNDBF / VESAF / VMEEF).
- Nhập số tiền đầu tư theo từng lần và ngày giao dịch (dữ liệu lưu ở Supabase, tách riêng theo quỹ/loại vàng).
- Tự động lấy NAV lịch sử từ API Fmarket, quy đổi ra số CCQ nhận được: `CCQ = số tiền / NAV`.
- Theo dõi vàng theo giá VND/lượng: mua tính theo giá bán ra, định giá hiện tại theo giá mua vào.
- Tính giá trị hiện tại, lãi/lỗ theo từng khoản và toàn danh mục.
- Biểu đồ hiệu suất theo thời gian (giá trị danh mục so với vốn đã bỏ vào).
- Cache lịch sử NAV/giá vàng vào Supabase, tự dùng cache khi API lỗi.
- Ngày không có NAV (cuối tuần, lễ) sẽ dùng NAV của ngày gần nhất trước đó.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS 4
- Supabase (Postgres) qua `@supabase/supabase-js`; đăng nhập + session cookie qua `@supabase/ssr`
- Recharts
- API nguồn:
  - `https://api.fmarket.vn` (công khai, không cần auth): `GET /home/product/{code}`, `POST /res/product/get-nav-history`
  - `https://www.vang.today/api/prices?type={code}&days=30` (công khai, không cần auth, giá VND/lượng, lịch sử tối đa 30 ngày)

## Chạy local

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

### 1. Tạo Supabase project

Tạo project tại [supabase.com](https://supabase.com), mở **SQL Editor** và chạy toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql). File này tạo các bảng `funds`, `transactions`, `nav_history`, `gold_transactions`, `gold_prices`, `savings_deposits`, bật RLS với policy single-user và seed danh sách quỹ.

Nếu project đã cài đặt từ trước, chạy thêm [`supabase/gold.sql`](./supabase/gold.sql) (bảng vàng), [`supabase/savings.sql`](./supabase/savings.sql) (sổ tiết kiệm) và [`supabase/auth.sql`](./supabase/auth.sql) (bật đăng nhập).

### 2. Điền env

Vào **Project Settings → API**, copy `Project URL` và `anon public key` vào `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Khởi động lại `npm run dev` sau khi sửa env.

### 3. Bật đăng nhập

1. Chạy [`supabase/auth.sql`](./supabase/auth.sql) trong **SQL Editor**: chuyển quyền đọc/ghi `transactions` và `gold_transactions` sang role `authenticated`.
2. Vào **Authentication → Users → Add user**, nhập email + mật khẩu và bật **Auto Confirm User**.
3. Khuyến nghị tắt **Allow new users to sign up** (Authentication → Providers → Email) để chỉ tài khoản bạn tạo mới đăng nhập được.
4. Mở app, bạn sẽ được chuyển tới `/login`; đăng nhập bằng tài khoản vừa tạo.

Middleware bảo vệ mọi trang (trừ `/login` và `/api`); phiên lưu bằng cookie do `@supabase/ssr` quản lý. Nút **Đăng xuất** nằm ở góc phải header.

## Import lịch sử mua từ Fmarket

Nếu có file asset report JSON của Fmarket (ví dụ trong `import_data/`), dùng script:

```bash
# Xem trước, không ghi DB
npm run import:fmarket -- import_data/fmarket_asset_report_2026-12-12.json

# Ghi vào Supabase
npm run import:fmarket -- import_data/fmarket_asset_report_2026-12-12.json --apply
```

Script map mỗi lô mua thành một giao dịch: `trade_date = purchase_date`, `nav = purchase_nav_vnd`, `units = quantity`, `amount = market_value_vnd - profit_loss_vnd` (giá vốn). Chạy lại cùng file sẽ bỏ qua các lô đã có (khớp theo quỹ + ngày + NAV + CCQ) nên không bị nhân đôi. Các dòng import được gắn `note = "Fmarket import <report_date>"`.

Khi RLS đã bật đăng nhập, thêm `SUPABASE_AUTH_EMAIL` và `SUPABASE_AUTH_PASSWORD` vào `.env.local` để script đăng nhập trước khi đọc/ghi.

Hoàn tác:

```sql
delete from public.transactions where note = 'Fmarket import 2026-12-12';
```

## Theo dõi vàng

- Hai loại vàng: **DOHCML** (DOJI HCM) và **SJ9999** (SJC Ring); thêm loại khác trong [`src/lib/gold-options.ts`](./src/lib/gold-options.ts).
- Giá lấy từ vang.today theo đơn vị **VND/lượng**. Khi mua, app dùng **giá bán ra**; khi định giá danh mục, app dùng **giá mua vào** (giá bán lại thực tế), nên chênh lệch mua/bán được phản ánh vào lãi/lỗ.
- Hỗ trợ nhập giá theo **lượng** hoặc **chỉ** (1 lượng = 10 chỉ); số lượng luôn được lưu theo lượng và hiển thị song song cả lượng/chỉ.
- API chỉ trả lịch sử 30 ngày gần nhất; app cache vào bảng `gold_prices` mỗi lần tải, và biểu đồ hiển thị 30 ngày gần nhất.
- Cache chỉ upsert ngày mới hoặc ngày có giá thay đổi, không ghi lại toàn bộ 30 ngày mỗi lần tải.
- Mua vàng cũ hơn 30 ngày: nhập giá mua thủ công ở form (form luôn cho phép sửa giá).

## Sổ tiết kiệm

- Mỗi sổ lưu: ngân hàng, số tiền gửi, lãi suất %/năm, kỳ hạn (tháng), ngày gửi và ghi chú.
- Lãi đơn trả cuối kỳ: `lãi = gốc × lãi suất%/năm × số ngày gửi / 365`, cộng dồn theo số ngày nguyên và dừng khi đáo hạn.
- Ngày đáo hạn = ngày gửi + kỳ hạn tháng (ngày cuối tháng được clamp, ví dụ 31/01 + 1 tháng → 28/02 hoặc 29/02).
- Lãi cập nhật theo ngày (giá trị đổi khi sang ngày mới); không tick theo giây và không cần Supabase Realtime.
- Danh sách ngân hàng gợi ý nằm ở [`src/lib/savings.ts`](./src/lib/savings.ts); vẫn có thể nhập tên ngân hàng tự do.
- Thêm sổ cũ hơn hôm nay: chọn ngày gửi trong quá khứ, app tự tính lãi đã tích luỹ tới hiện tại.
- Tab Tổng quan và báo cáo Telegram đã tính gồm giá trị/lãi sổ tiết kiệm.

## Import giao dịch vàng

File JSON cần có mảng `transactions` với `date`, `purchase_amount_vnd`, `quantity`, `unit_price_vnd` (ví dụ `import_data/gold_transactions_doji.json`):

```bash
# Xem trước — mặc định mã DOHCML và đơn vị "chỉ"
npm run import:gold -- import_data/gold_transactions_doji.json

# Ghi vào Supabase
npm run import:gold -- import_data/gold_transactions_doji.json --apply
```

Tuỳ chọn: `--code=SJ9999` nếu là vàng SJC, `--unit=luong` nếu file đã tính theo lượng. DB luôn lưu theo **lượng**: `quantity = quantity / 10`, `price = unit_price * 10` khi file dùng chỉ. Chạy lại cùng file sẽ bỏ qua giao dịch đã có (khớp theo mã vàng + ngày + giá + số lượng); các dòng import được gắn `note = "Import <mã vàng>"`. Script cũng dùng `SUPABASE_AUTH_EMAIL`/`SUPABASE_AUTH_PASSWORD` để đăng nhập khi RLS đã bật.

Hoàn tác:

```sql
delete from public.gold_transactions where note = 'Import DOHCML';
```

## Deploy lên Vercel

Repo đã sẵn sàng để deploy (Next.js App Router, middleware edge, build production pass). Cách nhanh nhất là import repo qua dashboard:

1. Vào [vercel.com/new](https://vercel.com/new), chọn **Import Git Repository** → `minhpham1990/track-invest`.
2. Framework Preset: **Next.js**; Root Directory, Build Command, Output Directory giữ mặc định.
3. Thêm Environment Variables (cho cả **Production** và **Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   
   Không thêm `SUPABASE_AUTH_EMAIL`/`SUPABASE_AUTH_PASSWORD` — hai biến này chỉ dùng cho script import ở máy local.
4. Bấm **Deploy**. Mỗi lần push lên `main`, Vercel sẽ tự build và deploy lại.
5. Sau khi có domain, vào Supabase → **Authentication → URL Configuration**:
   - **Site URL**: `https://your-app.vercel.app`
   - **Redirect URLs**: thêm `https://your-app.vercel.app/**`
6. Đảm bảo đã chạy `supabase/auth.sql`, đã tạo user đăng nhập và đã tắt sign-up công khai.

Nếu dùng báo cáo Telegram, thêm các env `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CRON_SECRET` như mục bên dưới.

## Báo cáo Telegram hằng ngày

- GitHub Actions chạy lúc **19:30 giờ VN** (12:30 UTC), gọi `POST /api/daily-report` kèm header `Authorization: Bearer <CRON_SECRET>`.
- Endpoint đọc giao dịch, lấy NAV/giá vàng mới nhất, tính tổng tài sản, lãi/lỗ và biến động so với phiên trước (gồm cả sổ tiết kiệm), rồi gửi Telegram.
- Tin nhắn gồm 4 dòng: tổng tài sản, biến động phiên trước, tổng lãi/lỗ, vốn đầu tư; thêm 1 dòng breakdown Quỹ · Vàng · Tiết kiệm nếu có sổ tiết kiệm.
- Biến động ngày được tính theo giá của lượng tài sản đang giữ tại phiên trước, nên khoản nạp thêm trong ngày không làm sai lệch con số.

**1. Tạo bot Telegram**
- Chat với `@BotFather` → `/newbot` → lấy **bot token**.
- Nhắn một tin bất kỳ cho bot, sau đó mở `https://api.telegram.org/bot<TOKEN>/getUpdates` và lấy `result[0].message.chat.id`.

**2. Env trên Vercel** (Production):
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase → Settings → API → `service_role` (chỉ dùng server-side)
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `CRON_SECRET` — chuỗi bí mật bất kỳ, ví dụ tạo bằng `openssl rand -hex 32`

Redeploy sau khi thêm env.

**3. GitHub Actions**
- Repo → **Settings → Secrets and variables → Actions → New repository secret**: tên `CRON_SECRET`, giá trị trùng với Vercel.
- Workflow: `.github/workflows/daily-report.yml`. Có thể chạy tay tại tab **Actions → Daily investment report → Run workflow**.

**4. Chạy thử**
```powershell
# Local: thêm các env trên vào .env.local rồi chạy dev
curl.exe -X POST http://localhost:3000/api/daily-report `
  -H "Authorization: Bearer <CRON_SECRET>"

# Production
curl.exe -X POST https://invest.baminh.io.vn/api/daily-report `
  -H "Authorization: Bearer <CRON_SECRET>"
```

Nếu lỗi, endpoint trả JSON `{ error }` và cố gửi thêm một tin báo lỗi qua Telegram.

Nếu dùng Vercel CLI: `npx vercel login` → `npx vercel link` → thêm env bằng `npx vercel env add NEXT_PUBLIC_SUPABASE_URL production` (và `preview`) → `npx vercel --prod`.

## Ghi chú bảo mật

- App dùng anon key ở trình duyệt nhưng **bắt buộc đăng nhập** (Supabase Auth). Middleware chặn mọi trang khi chưa có phiên.
- Sau khi chạy `supabase/auth.sql`, bảng `transactions`, `gold_transactions` và `savings_deposits` chỉ cho role `authenticated` đọc/ghi. Bảng `funds`, `nav_history`, `gold_prices` vẫn mở cho anon để API cache giá thị trường hoạt động — đây là dữ liệu công khai, không chứa thông tin cá nhân.
- Nên tắt **Allow new users to sign up** trong Supabase để chỉ tài khoản bạn tạo thủ công mới đăng nhập được. Nếu vẫn muốn mở sign-up, dùng phần tuỳ chọn trong `supabase/auth.sql` để giới hạn theo email.
- Endpoint `/api/daily-report` được bảo vệ bằng `CRON_SECRET`; GitHub Actions chỉ giữ secret này, không giữ service role key.
- `SUPABASE_SERVICE_ROLE_KEY` và `TELEGRAM_BOT_TOKEN` chỉ đặt trong env server của Vercel (và `.env.local` khi test), tuyệt đối không đặt `NEXT_PUBLIC_`.
- Không commit `.env.local`; file này đã nằm trong `.gitignore`.

## Thêm quỹ mới

Danh sách quỹ nằm trong [`src/lib/funds.ts`](./src/lib/funds.ts). Để thêm một quỹ:

1. Thêm entry `{ code, name }` vào `FUND_OPTIONS`.
2. Lấy `product_id` từ `GET https://api.fmarket.vn/home/product/{code}` và thêm dòng tương ứng vào bảng `funds` (chạy lại phần `insert` cuối file `supabase/schema.sql`).

App cũng tự upsert thông tin quỹ vào bảng `funds` mỗi lần gọi API NAV, nên bước 2 có thể bỏ qua nếu quỹ đã được chọn ít nhất một lần.
