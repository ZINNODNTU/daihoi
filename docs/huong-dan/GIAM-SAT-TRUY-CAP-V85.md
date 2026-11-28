# V85 — Trung tâm giám sát truy cập và vận hành Đại Hội Số (28/11/2026)

## Mục tiêu và phạm vi

Hệ thống có 4 lớp quan sát, không được đánh đồng:

1. **Live presence (đã viết mã, chưa kích hoạt production):** người đang online, đang tương tác, số trình duyệt, nhóm tài khoản, khu vực đang xem, phân bố theo Đại hội khi nhận diện được. Trang /dashboard/monitoring.
2. **Traffic history (đã viết mã, chưa kích hoạt production):** người riêng biệt từng ngày theo giờ Việt Nam, 14 ngày, số người duy nhất hôm nay. Không phải pageviews.
3. **Incident/error (tận dụng sẵn):** system_logs/system_incidents, phân nhóm lỗi, yêu cầu chưa xử lý 24 giờ, liên kết /dashboard/system-logs.
4. **Infrastructure / APM / uptime (đề xuất, chưa cài):** Vercel Web Analytics, Sentry, Uptime Kuma; Grafana/OpenTelemetry chỉ khi có backend/hosting riêng.

Các repository và tài liệu đối chiếu:
- https://github.com/supabase/supabase, https://supabase.com/docs/guides/realtime/presence
- https://github.com/vercel/analytics, https://vercel.com/docs/analytics/quickstart
- https://github.com/getsentry/sentry-javascript
- https://github.com/louislam/uptime-kuma
- https://github.com/PostHog/posthog
- https://github.com/grafana/grafana

**Không sao chép một stack quản trị khác và không cài mọi SDK cùng lúc.** V85 giữ Next.js 16, Supabase PostgreSQL/Auth/RLS, trang Admin và nhật ký hiện tại. Không thêm thư viện npm hoặc máy chủ mới.

## Thiết kế live counter

- Client gốc src/components/monitoring-heartbeat.tsx gửi heartbeat khoảng **75–85 giây**, tạm dừng khi tab ẩn; gửi trạng thái mới khi hiện/ẩn hoặc chuyển trang.
- API POST /api/monitoring/heartbeat chỉ nhận JSON nhỏ, chặn nguồn cross-site, phân nhóm đường dẫn bằng allowlist. Không lưu đường dẫn gốc, query string, mã QR, IP, email, user-agent, mật khẩu hay URL chứa token.
- HTTP-only cookie 7 ngày chỉ chứa random UUID + HMAC, có thể dùng `MONITORING_SIGNING_SECRET` (>=32 ký tự) hoặc `QR_HMAC_SECRET`, hoặc khóa server `SUPABASE_SECRET_KEY`/`SUPABASE_SERVICE_ROLE_KEY` làm fallback theo domain-separation. Database chỉ lưu SHA-256 của random visitor ID.
- Tài khoản đã xác thực lấy danh tính từ Supabase Auth phía server, tuyệt đối không tin role/congress từ trình duyệt. Admin/BTC lấy vai trò từ profiles/btc_accounts; delegate từ delegates. Khi người dùng tham dự nhiều Đại hội và không xác định được Đại hội hiện hành, kết quả thuộc phạm vi toàn nền tảng nhưng **không gán bừa** vào một Đại hội.
- SQL v85 dùng `monitoring_touch_v85` thực hiện upsert hai bảng trong cùng transaction:
  - `monitoring_presence_v85`: trạng thái kết nối gần đây; không coi 1 tab = 1 người.
  - `monitoring_daily_visitors_v85`: mỗi trình duyệt/ngày một hàng; ngăn đếm nhiều heartbeat thành nhiều lượt khách.
- `monitoring_overview_v85` và `monitoring_daily_summary_v85` tính DISTINCT tại PostgreSQL, không kéo danh sách định danh về trình duyệt.
- **Online** = có heartbeat trong 3 phút; **đang tương tác** = tab hiện và hoạt động trong 2 phút; **sessions** = số trình duyệt được ghi nhận. Một người đăng nhập 2 thiết bị chỉ được tính 1 người online, nhưng có thể tính 2 sessions. Khách chưa đăng nhập tính theo trình duyệt, không thể khẳng định là 2 con người khác nhau.
- GET /api/admin/monitoring/overview xác minh `getSystemLogAccess`: Super Admin xem toàn hệ thống, Admin BTC chỉ xem dữ liệu có `congress_id` nằm trong phạm vi. Không có API xuất danh sách người đang online hay PII.
- Công việc điểm danh, QR, thẻ đại biểu không phụ thuộc vào thành công của API telemetry. Khi migration chưa có, API giám sát trả 503 và UI báo lỗi, không tự hiển thị 0 như thể mọi người đều offline.

## Ranh giới tin cậy và độ chính xác

- Phần thống kê theo Đại hội **chưa bao phủ hết** người truy cập trang chủ, đăng nhập, hoặc người tham gia nhiều Đại hội. Đó là số phiên xác định được phạm vi, không phải tổng người dự Đại hội.
- Khách chưa đăng nhập có thể bị trình chặn script, mất mạng hoặc bot gây nhiễu. Không dùng số online làm bằng chứng danh tính hoặc kết luận về tỷ lệ tham dự.
- Không ghi lộ thông tin từ màn hình truy cập giả lập Admin.
- Chưa có WAF rate-limit tập trung cho endpoint heartbeat; khi bật public cần theo dõi lưu lượng bất thường, hạn mức DB và sử dụng Vercel Firewall nếu cần.
- Ưu tiên xử lý tập trung lỗi hệ thống đang có trước khi cài Sentry/PostHog. Session replay phải xem xét riêng quyền riêng tư và **không được ghi ảnh, phiếu bầu, thẻ, mật khẩu hoặc QR**.

## Quy trình phát hành an toàn

1. Kiểm tra chính xác Supabase Project Ref `pnxdxdagpeyqarucdphk`; kiểm tra backup và migration lịch sử. Tuyệt đối không chạy trên project khác.
2. Review và áp dụng **một lần** file `supabase/upgrade-monitoring-presence-v85.sql` (idempotent). Kiểm tra quyền table/RPC service_role, RLS và schema.
3. Khuyến nghị thiết lập biến Vercel `MONITORING_SIGNING_SECRET` mạnh; không dùng NEXT_PUBLIC cho khóa bí mật. Runtime có fallback phân tách miền sang `QR_HMAC_SECRET` hoặc server Supabase secret nếu cần. Heartbeat production đã chạy thành công nhưng cấu hình biến riêng chưa được xác minh. Không log secrets.
4. Chạy `node --test tests/monitoring-presence-v85.test.mjs`, `node --test tests/*.test.mjs`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
5. Triển khai bản mới qua GitHub/Vercel khi migration đã được xác nhận. **Mã V85 local không tự đồng nghĩa đang chạy production.**
6. Thử trên 2 thiết bị, 2 tab cùng tài khoản; một khách chưa login; đại biểu thuộc nhiều Đại hội; tài khoản BTC khác Đại hội; người dùng thoát tab/mất mạng; xác minh trong tối đa 3 phút chỉ số giảm.
7. Thử đủ 20 → 50 → 100 → 200 người với tài khoản riêng trên **staging**, theo dõi request/s, 429, 5xx, p95 API, số write/s Supabase và không ảnh hưởng điểm danh. Đặt ngân sách lỗi, dừng khi vượt ngưỡng.
8. **Đã kích hoạt dọn dữ liệu trên production:** migration `supabase/upgrade-monitoring-retention-cron-v85.sql` bật `pg_cron`, tạo job `daihoi-monitoring-v85-prune` (job ID 1, `active=true`) chạy lúc 19:00 UTC mỗi ngày (02:00 Việt Nam), chỉ gọi `SELECT public.monitoring_prune_v85();`. Giữ trạng thái tối đa 30 ngày và dữ liệu theo ngày 90 ngày. Kiểm tra lịch sử thực thi sau lần chạy đầu tiên.

### Môi trường development

Mặc định API heartbeat trả 204 **không ghi DB** nếu `VERCEL_ENV` không phải `production`. Nếu test local có chủ đích trên DB thử nghiệm, đặt `MONITORING_ALLOW_LOCAL=true` ở môi trường cục bộ. Không vô tình bắn thống kê QA vào production.

## Bổ sung giám sát cấp hạ tầng

- **Vercel Analytics:** enable project, cài `@vercel/analytics` nếu cần và nhúng `Analytics` ở layout để đo pageviews / referrers / browsers. Không coi là concurrent-online.
- **Sentry:** chỉ cài khi có DSN được cấp, sampling hợp lý, scrub PII, performance transactions và source maps.
- **Uptime Kuma:** có thể dùng một host giám sát độc lập theo HTTP/TLS để biết website chết/khởi động lại; host này **không** thay thế kiểm tra truy vấn Supabase và endpoint nghiệp vụ có đăng nhập.
- **PostHog:** tùy chọn analytics sự kiện ẩn danh ở các trang được phép; không mặc định bật session replay.
- **Grafana/Prometheus/Loki/Tempo:** chỉ khi phát sinh nhu cầu giám sát đa dịch vụ hoặc có hạ tầng riêng; không triển khai cả stack cho 200 đại biểu.

### Nghiệm thu

- Online và active phân biệt được; dedupe 2 tab/cùng tài khoản.
- Chỉ Admin đúng phạm vi mới đọc API và dashboard.
- Anonymous, delegate không xem được kết quả tổng hợp, các bảng private không lộ qua anon/authenticated.
- Không lưu URL/token nhạy cảm, PII hay mật khẩu.
- Migration chạy được và chạy lại được trên PGlite; production có backup/rollback.
- Khi Supabase không sẵn sàng, monitoring báo `503` nhưng điểm danh/điều hành không chịu ảnh hưởng từ telemetry.
- Không công bố khả năng chịu tải 200 người nếu chưa có kết quả benchmark E2E.

**Trạng thái 28/11/2026 — production đã kích hoạt:** commit V85 `40c31d0` được push lên `main` tại `ZINNODNTU/daihoi`, Vercel kiểm tra `success`; trang `/dashboard/monitoring` HTTP 200, API thống kê không xác thực HTTP 401, heartbeat production trả HTTP 204 và cấp cookie. Supabase project `pnxdxdagpeyqarucdphk`: hai bảng V85 tồn tại, RLS bật, anon/authenticated không đọc trực tiếp, service_role thực thi RPC; kiểm tra sau heartbeat ghi nhận 2 dòng presence và 2 dòng daily. Cron `daihoi-monitoring-v85-prune` đã được xác nhận active, chưa có lượt chạy định kỳ đầu tiên. Chưa enable Vercel Analytics/Sentry/Uptime Kuma, chưa benchmark tải 200 đại biểu, chưa xác nhận backup ngoài hệ thống.
