# FundTrack

Webapp ghi lại từng lần đầu tư **chứng chỉ quỹ** và **vàng**, tính lãi/lỗ theo NAV thực tế của quỹ mở trên [Fmarket](https://fmarket.vn) và giá vàng từ [vang.today](https://www.vang.today). Quỹ hỗ trợ sẵn: **MBVF**, **VNDBF**, **VESAF**, **VMEEF**. Loại vàng: **DOHCML**, **SJ9999**.

## Tính năng

- Tab **Tổng quan**: tổng tài sản quỹ + vàng, tổng lãi/lỗ, phân bổ, biểu đồ hiệu suất theo từng danh mục và bảng vị thế chi tiết.
- Tab **Chứng chỉ quỹ** / **Vàng**, lựa chọn được lưu lại cho lần mở sau.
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
- Supabase (Postgres) qua `@supabase/supabase-js`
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

Tạo project tại [supabase.com](https://supabase.com), mở **SQL Editor** và chạy toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql). File này tạo các bảng `funds`, `transactions`, `nav_history`, `gold_transactions`, `gold_prices`, bật RLS với policy single-user và seed danh sách quỹ.

Nếu project đã cài đặt từ trước, chỉ cần chạy thêm [`supabase/gold.sql`](./supabase/gold.sql) để bật tính năng vàng.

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

## Theo dõi vàng

- Hai loại vàng: **DOHCML** (DOJI HCM) và **SJ9999** (SJC Ring); thêm loại khác trong [`src/lib/gold-options.ts`](./src/lib/gold-options.ts).
- Giá lấy từ vang.today theo đơn vị **VND/lượng**. Khi mua, app dùng **giá bán ra**; khi định giá danh mục, app dùng **giá mua vào** (giá bán lại thực tế), nên chênh lệch mua/bán được phản ánh vào lãi/lỗ.
- Hỗ trợ nhập giá theo **lượng** hoặc **chỉ** (1 lượng = 10 chỉ); số lượng luôn được lưu theo lượng và hiển thị song song cả lượng/chỉ.
- API chỉ trả lịch sử 30 ngày gần nhất; app cache vào bảng `gold_prices` mỗi lần tải, và biểu đồ hiển thị 30 ngày gần nhất.
- Cache chỉ upsert ngày mới hoặc ngày có giá thay đổi, không ghi lại toàn bộ 30 ngày mỗi lần tải.
- Mua vàng cũ hơn 30 ngày: nhập giá mua thủ công ở form (form luôn cho phép sửa giá).

## Import giao dịch vàng

File JSON cần có mảng `transactions` với `date`, `purchase_amount_vnd`, `quantity`, `unit_price_vnd` (ví dụ `import_data/gold_transactions_doji.json`):

```bash
# Xem trước — mặc định mã DOHCML và đơn vị "chỉ"
npm run import:gold -- import_data/gold_transactions_doji.json

# Ghi vào Supabase
npm run import:gold -- import_data/gold_transactions_doji.json --apply
```

Tuỳ chọn: `--code=SJ9999` nếu là vàng SJC, `--unit=luong` nếu file đã tính theo lượng. DB luôn lưu theo **lượng**: `quantity = quantity / 10`, `price = unit_price * 10` khi file dùng chỉ. Chạy lại cùng file sẽ bỏ qua giao dịch đã có (khớp theo mã vàng + ngày + giá + số lượng); các dòng import được gắn `note = "Import <mã vàng>"`.

Hoàn tác:

```sql
delete from public.gold_transactions where note = 'Import DOHCML';
```

## Ghi chú bảo mật

App dùng anon key ở trình duyệt với policy `allow all` cho các bảng — phù hợp cho công cụ cá nhân, một người dùng, không đăng nhập. **Không nên deploy public ở trạng thái này**: ai có anon key cũng đọc/ghi được dữ liệu. Nếu cần public, hãy bật Supabase Auth và giới hạn policy theo `auth.uid()`.

## Thêm quỹ mới

Danh sách quỹ nằm trong [`src/lib/funds.ts`](./src/lib/funds.ts). Để thêm một quỹ:

1. Thêm entry `{ code, name }` vào `FUND_OPTIONS`.
2. Lấy `product_id` từ `GET https://api.fmarket.vn/home/product/{code}` và thêm dòng tương ứng vào bảng `funds` (chạy lại phần `insert` cuối file `supabase/schema.sql`).

App cũng tự upsert thông tin quỹ vào bảng `funds` mỗi lần gọi API NAV, nên bước 2 có thể bỏ qua nếu quỹ đã được chọn ít nhất một lần.
