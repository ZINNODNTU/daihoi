# V89 — Biểu đồ online và danh sách tài khoản đang trực tuyến

## Chức năng
Trang `/dashboard/monitoring` hiển thị:

- Biểu đồ cột số người dùng duy nhất mỗi ngày trong 14 ngày (có từ V85).
- Biểu đồ xu hướng **online** cập nhật theo chu kỳ dashboard 20 giây. Biểu đồ này lưu tạm tại trình duyệt trong thời gian đang mở trang, **không** phải lịch sử số người đồng thời của những giờ trước.
- Danh sách tài khoản đăng nhập hiện online, gồm tên, email đăng nhập (nếu có hồ sơ BTC/đại biểu), MSSV, vai trò, Đại hội, khu vực đang xem, trạng thái tương tác, số phiên trình duyệt và lần heartbeat gần nhất.
- Tìm kiếm họ tên/email/MSSV, lọc vai trò, Đại hội, trạng thái, phân trang 15 tài khoản.
- Khách không đăng nhập chỉ có số lượng tổng hợp; không cố định danh tính của khách.

## Kỹ thuật và phân quyền

- **Không cần migration:** tận dụng bảng riêng tư `monitoring_presence_v85` cùng `profiles`, `btc_accounts`, `delegates` và `congresses` đã có.
- Endpoint `GET /api/admin/monitoring/online` gọi `getSystemLogAccess()`. Không đăng nhập trả 401, không có quyền trả 403, lỗi nguồn trả 503; không lộ dữ liệu lỗi hoặc kết quả cũ như số live.
- Admin BTC: truy vấn session **được lọc congress_id ngay ở Postgres**, kết quả nhận diện từ BTC/delegates cũng được lọc theo Đại hội được cấp. Danh sách BTC chỉ giữ người có hồ sơ BTC hoặc đại biểu đang hoạt động thuộc chính Đại hội đó, không hiển thị danh tính tài khoản ngoài Đại hội vừa ghé cổng khách công khai. Super Admin xem toàn hệ thống.
- Cơ chế xác định user và role ở heartbeat chạy trên server theo Supabase Auth. Không tin dữ liệu vai trò hay danh tính từ client.
- Gộp các phiên theo `user_id`; chọn khu vực từ phiên có heartbeat mới nhất, `sessions` hiển thị số trình duyệt và `active` là có tương tác gần đây.
- Online: nhịp cuối trong 3 phút; tương tác: tab hiện và có active trong 2 phút; giới hạn scan 800 phiên và hiển thị 250 tài khoản gần nhất, có cảnh báo khi vượt giới hạn.
- Chỉ truyền các trường cần thiết tới trình duyệt admin có quyền; không thu thập IP, user-agent, thiết bị nhận dạng hay URL/tokens; API gắn `private, no-store`.
- Việc đo online là ước lượng theo heartbeat, không phải danh sách mọi phiên Supabase Auth hoặc bằng chứng đã tham dự/điểm danh; người dùng bị chặn JS/mất mạng có thể không xuất hiện.
- Tài khoản đại biểu có thể thuộc nhiều Đại hội: khi không xác định được Đại hội từ trang hiện hành, chỉ Super Admin thấy, BTC không xem được ngoài phạm vi.

## Kiểm tra
- `node --test tests/monitoring-online-v89.test.mjs tests/monitoring-presence-v85.test.mjs`.
- `npx eslint src/components/monitoring-online-panel.tsx src/components/monitoring-center.tsx src/app/api/admin/monitoring/online/route.ts src/lib/monitoring-online.ts`.
- `npx tsc --noEmit`, `npm run build`, `node --test tests/*.test.mjs`.
- Sau khi deploy, kiểm tra endpoint khi chưa đăng nhập trả 401; kiểm tra bằng tài khoản Super Admin và BTC thuộc hai Đại hội khác nhau. Không dùng cookie của người thật trong log hoặc test.

## Phạm vi
V89 chỉ bổ sung API và giao diện giám sát. Không thay đổi schema/database migration V85, không thay đổi đăng nhập, BCH, tài khoản BTC hoặc nghiệp vụ điểm danh.
