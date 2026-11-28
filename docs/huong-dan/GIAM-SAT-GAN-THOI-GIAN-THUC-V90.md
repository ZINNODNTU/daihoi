# V90 — Giám sát online gần thời gian thực, cân bằng Supabase

## Vì sao cần thay đổi
V85/V89 dùng heartbeat 75–85 giây, dashboard polling 20 giây và coi người dùng online trong 180 giây. Khi rời trang hoặc mất mạng, số người online có thể duy trì nhiều phút. Đây là thống kê **presence theo heartbeat**, không phải kết nối WebSocket thực sự.

## Triển khai V90
- Heartbeat của tab đang mở theo nhịp khoảng 32–40 giây, giới hạn một lần gửi tự phát/25 giây; gửi sớm khi mở trang, đổi đường dẫn, tab xuất hiện/ẩn hoặc đóng trang (fetch keepalive).
- Chỉ số Admin làm mới 10 giây/lần khi tab quản trị đang hiển thị, chặn các yêu cầu đồng thời trùng nhau.
- SQL `monitoring_overview_v85`: **online** chỉ tính phiên `is_visible=true` nhận heartbeat trong **75 giây**, **active** là có tương tác trong **60 giây**.
- API danh sách `/api/admin/monitoring/online` dùng cùng cửa sổ 75 giây và điều kiện `is_visible`; không có độ lệch 3 phút giữa biểu đồ và danh sách.
- Trình duyệt bị tắt đột ngột, mất mạng hoặc JS bị chặn vẫn có thể mất tối đa khoảng 75 giây để bị loại; thêm độ trễ lấy mẫu dashboard tối đa ~10 giây. Đây là near-realtime chứ **không phải** tức thời tuyệt đối.
- Khoảng 200 tab hiển thị sẽ tạo trung bình khoảng 5–6 yêu cầu heartbeat/giây (không tính thao tác đặc biệt), gấp ~2 lần V85; không khẳng định đã được load-test 200 tài khoản.
- Không bật Supabase Realtime Presence mặc định: giới hạn kết nối tối đa gói Free 200 đồng thời, cần dành ngân sách cho các màn hình điểm danh realtime hiện có. Khi cần WebSocket thực sự phải thiết kế riêng phòng kín, kiểm quyền, tránh phát tán tên tài khoản/QR/tokens lên public channel.

## Không cần migration để chạy production
API `/api/admin/monitoring/overview` V90 tính dữ liệu online từ `monitoring_presence_v85` **trên server** với khóa service role, lọc Đại hội ngay trong truy vấn SQL và chỉ trả kết quả tổng hợp. Không gửi danh sách định danh/visitor key về trình duyệt. API dùng cùng cửa sổ 75 giây với API danh sách tài khoản, nên **không cần sửa RPC/database trước khi release**.
Tệp `supabase/upgrade-monitoring-freshness-v90.sql` là tối ưu hóa **tùy chọn** cho người dùng gọi trực tiếp RPC `monitoring_overview_v85` cũ; chưa áp dụng lên production, không phải điều kiện kích hoạt V90. Giới hạn scan 1.500 session để tránh kéo dữ liệu vô hạn; nếu vượt mức sẽ báo 503 rõ ràng. Khi cần quy mô lớn hơn, nên chuyển lại sang RPC có aggregate tại DB sau khi áp dụng migration và benchmark.

## Kiểm chứng
`node --test tests/monitoring-freshness-v90.test.mjs tests/monitoring-online-v89.test.mjs tests/monitoring-presence-v85.test.mjs`: PGlite kiểm tra hidden -> offline ngay; TTL 75s; active 60s; quyền anon vẫn bị khóa; test frontend.
Sau release: mở 2 tab khác trình duyệt, quan sát từ bảng online, chuyển tab ẩn, quay lại, đóng trang, mô phỏng ngắt mạng; theo dõi chi phí RPC/Auth, 429, 5xx, latency và Free plan quotas.
