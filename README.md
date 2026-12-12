# FundTrack

Webapp ghi lại từng lần đầu tư chứng chỉ quỹ và tính lãi/lỗ theo NAV thực tế của quỹ mở trên [Fmarket](https://fmarket.vn). Quỹ hỗ trợ sẵn: **MBVF**, **VNDBF**, **VESAF**, **VMEEF**.

## Tính năng

- Chọn quỹ đang theo dõi (MBVF / VNDBF / VESAF / VMEEF); lựa chọn được lưu lại cho lần mở sau.
- Nhập số tiền đầu tư theo từng lần và ngày giao dịch (dữ liệu lưu ở Supabase, tách riêng theo quỹ).
- Tự động lấy NAV lịch sử từ API Fmarket, quy đổi ra số CCQ nhận được: `CCQ = số tiền / NAV`.
- Tính giá trị hiện tại, lãi/lỗ theo từng khoản và toàn danh mục.
- Biểu đồ hiệu suất theo thời gian (giá trị danh mục so với vốn đã bỏ vào).
- Cache lịch sử NAV vào Supabase, tự dùng cache khi API Fmarket lỗi.
- Ngày không có NAV (cuối tuần, lễ) sẽ dùng NAV của ngày gần nhất trước đó.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS 4
- Supabase (Postgres) qua `@supabase/supabase-js`
- Recharts
- API nguồn: `https://api.fmarket.vn` (endpoint công khai, không cần auth)
  - `GET /home/product/{code}` → thông tin quỹ
  - `POST /res/product/get-nav-history` → lịch sử NAV

## Chạy local

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

### 1. Tạo Supabase project

Tạo project tại [supabase.com](https://supabase.com), mở **SQL Editor** và chạy toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql). File này tạo 3 bảng `funds`, `transactions`, `nav_history`, bật RLS với policy single-user và seed quỹ MBVF.

### 2. Điền env

Vào **Project Settings → API**, copy `Project URL` và `anon public key` vào `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Khởi động lại `npm run dev` sau khi sửa env.

## Import lịch sử mua từ Fmarket

Nếu có file asset report JSON của Fmarket (ví dụ trong `import_data/`), dùng script:

```bash
# Xem trước, không ghi DB
npm run import:fmarket -- import_data/fmarket_asset_report_2026-12-12.json

# Ghi vào Supabase
npm run import:fmarket -- import_data/fmarket_asset_report_2026-12-12.json --apply
```

Script map mỗi lô mua thành một giao dịch: `trade_date = purchase_date`, `nav = purchase_nav_vnd`, `units = quantity`, `amount = market_value_vnd - profit_loss_vnd` (giá vốn). Chạy lại cùng file sẽ bỏ qua các lô đã có (khớp theo quỹ + ngày + NAV + CCQ) nên không bị nhân đôi. Các dòng import được gắn `note = "Fmarket import <report_date>"`.

Hoàn tác:

```sql
delete from public.transactions where note = 'Fmarket import 2026-12-12';
```

## Ghi chú bảo mật

App dùng anon key ở trình duyệt với policy `allow all` cho cả 3 bảng — phù hợp cho công cụ cá nhân, một người dùng, không đăng nhập. **Không nên deploy public ở trạng thái này**: ai có anon key cũng đọc/ghi được dữ liệu. Nếu cần public, hãy bật Supabase Auth và giới hạn policy theo `auth.uid()`.

## Thêm quỹ mới

Danh sách quỹ nằm trong [`src/lib/funds.ts`](./src/lib/funds.ts). Để thêm một quỹ:

1. Thêm entry `{ code, name }` vào `FUND_OPTIONS`.
2. Lấy `product_id` từ `GET https://api.fmarket.vn/home/product/{code}` và thêm dòng tương ứng vào bảng `funds` (chạy lại phần `insert` cuối file `supabase/schema.sql`).

App cũng tự upsert thông tin quỹ vào bảng `funds` mỗi lần gọi API NAV, nên bước 2 có thể bỏ qua nếu quỹ đã được chọn ít nhất một lần.
