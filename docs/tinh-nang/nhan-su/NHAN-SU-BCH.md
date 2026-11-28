# Danh sách trích ngang nhân sự giới thiệu Ban Chấp hành

Trang trong menu Đại hội: **Trích ngang nhân sự BCH**.

## Giao diện xem nhân sự BCH trên cổng đại biểu (bản cập nhật desktop)

- Tại `/my-card/bch`, màn hình **từ 1024 px** hiển thị **tất cả ứng viên trong một lưới flashcard**: hai cột ở cỡ laptop, ba cột ở màn hình lớn, mỗi card có ảnh, họ tên, chức vụ và đầy đủ các trường trích ngang. Danh sách giữ đúng `display_order` của BTC; không phân trang hay che bớt hồ sơ.
- Trên điện thoại và tablet nhỏ hơn 1024 px, giữ bộ thẻ vuốt trái/phải `react-swipeable-cards`, nút Trước/Tiếp và tính năng chuyển nhanh.
- Bộ lọc theo Đại hội, tìm theo tên/chức vụ cùng áp dụng cho cả hai dạng giao diện; số lượng kết quả phản ánh chính xác các hồ sơ đang hiển thị.
- Ảnh trên lưới desktop tải khi cuộn đến vùng nhìn thấy để tránh tải đồng loạt; ảnh lấy qua API đã phân quyền, không công khai bucket.
- Chỉ thay đổi giao diện: không cần migration Supabase mới; cần phát hành bản build Next.js mới để xem trên website.

## Chuẩn hóa chữ in hoa khi hiển thị tên ứng cử viên BCH (28/11/2026)

- Họ tên ứng cử viên BCH Đoàn/Hội **luôn hiển thị CHỮ IN HOA**, có giữ đầy đủ dấu tiếng Việt, không phụ thuộc cách viết trong biểu mẫu hoặc Excel. Ví dụ: `nguyễn thị liệu` → `NGUYỄN THỊ LIỆU`.
- Áp dụng thống nhất ở flashcard vuốt trên điện thoại, lưới flashcard máy tính, menu chuyển thẻ, cổng đại biểu, cổng khách, danh sách quản lý, kiểm phiếu và màn hình ra mắt BCH khóa mới.
- Chỉ định dạng tại lớp hiển thị bằng `formatBchCandidateName` (`src/lib/bch-display-name.ts`); **không ghi đè `full_name` trong Supabase**, không tự thay đổi giá trị biểu mẫu, dữ liệu Excel hay logic tìm kiếm/sắp xếp. Không cần migration.

## Tối ưu họ tên dài trên flashcard (28/11/2026)

- Giữ nguyên họ tên **IN HOA, đầy đủ dấu** của ứng cử viên BCH Đoàn/Hội; không cắt dấu ba chấm hoặc ẩn chữ cuối.
- Tên từ **4 thành phần** được dùng cỡ chữ responsive nhỏ hơn khi card hẹp; tên rất dài (5 từ trở lên hoặc từ 30 ký tự) tiếp tục co hợp lý, không hạ dưới 16px.
- CSS `text-wrap: balance` chia đều số từ giữa hai dòng nếu màn hình quá hẹp để hiển thị một dòng; tránh bố cục 3 từ ở dòng trên và một từ đơn lẻ dòng dưới.
- Áp dụng tự động tại `CandidateProfile` chung của cổng **đại biểu và khách mời** trên **điện thoại và máy tính**, bao gồm hồ sơ BCH khóa mới. Không làm đổi nội dung Supabase, API, Excel hoặc ảnh.
- Phần đầu flashcard BCH hiển thị hai tầng gọn: **Đoàn TNCS Hồ Chí Minh** hoặc **Hội Sinh viên Việt Nam** ở dòng trên; **tên khoa/đơn vị** tách từ tên Đại hội ở dòng dưới. Không lặp lại cụm "Đại hội Đại biểu" trong flashcard; tiêu đề Đại hội đầy đủ ở khu vực khác vẫn giữ nguyên.

## Các trường dữ liệu (bắt buộc)

Họ tên, Năm sinh, Quê quán, Dân tộc, Trình độ, Năm vào Đoàn,
Chức vụ hiện tại. Có trường Thứ tự trình bày để BTC sắp thứ tự
trong danh sách.

## Quy trình

1. Quản trị viên mở trang → Thêm nhân sự.
2. Có thể chọn từ danh sách đại biểu hiện có để điền nhanh Họ tên
   và Chức vụ, hoặc nhập một nhân sự độc lập không có tài khoản đại biểu.
3. Điền đủ bảy trường trích ngang; hệ thống kiểm tra giới hạn ký tự,
   năm sinh và năm vào Đoàn.
4. Bấm Thêm vào danh sách; có thể Sửa / Xóa khi cần.
5. Tìm nhanh theo họ tên, quê quán, dân tộc, trình độ, chức vụ.
6. Bấm Xuất Excel để tải bảng đầy đủ với tiêu đề cột
   STT – Họ tên – Năm sinh – Quê quán – Dân tộc – Trình độ –
   Năm vào Đoàn – Chức vụ hiện tại; xuất đủ danh sách kể cả
   khi đang bật bộ lọc tìm kiếm.
7. Nhiều Đại hội lưu danh sách hoàn toàn tách biệt. Danh sách
   mới tạo là **đề xuất giới thiệu**, không phải kết quả bầu BCH.

## Phân quyền và bảo vệ dữ liệu

Migration: supabase/upgrade-bch-candidates-v8.sql.
Bảng: public.bch_candidates. RLS và các GRANT được thiết lập trực tiếp,
không truy cập bằng Service Key trên API giao diện.

- Super Admin / quản trị Đại hội: xem, thêm, sửa, xóa và xuất Excel.
- Thư ký Đại hội: xem và xuất Excel.
- Tài khoản điểm danh, đại biểu, khách mời, ẩn danh: không được đọc.
- API xác thực phiên đăng nhập và congress_id cho từng yêu cầu;
  bản ghi không được sửa/xóa vượt phạm vi Đại hội.
- Hồ sơ nhân sự chứa dân tộc, quê quán và năm sinh: chỉ đưa vào
  danh sách người được BTC phê duyệt, không tự công khai trên trang khách.
- Không tự tạo hồ sơ đại biểu hoặc cấp tài khoản từ danh sách giới thiệu BCH.

Dữ liệu được bổ sung vào snapshot logic của npm run backup:supabase.
Đã áp dụng migration trên Supabase project pnxdxdagpeyqarucdphk.


## Ảnh chân dung nhân sự BCH (nâng cấp v9)

Mỗi hồ sơ nhân sự giới thiệu BCH có ảnh riêng (không bắt buộc), cả khi
người đó chưa có tài khoản hoặc hồ sơ đại biểu.

- Trong **Thêm nhân sự** hoặc **Sửa nhân sự**, chọn **Tải và chỉnh ảnh**.
  Công cụ dùng chung với danh sách Đại biểu: tải JPG/PNG/WebP,
  tự xóa nền qua MediaPipe trên thiết bị, thay bằng nền trắng,
  kéo ảnh và điều chỉnh crop tỷ lệ 3:4 chuẩn **600×800 px**.
- Nếu đã chọn một đại biểu có ảnh, bấm **Lấy ảnh từ đại biểu** để sao
  chép ảnh chuẩn vào bản nháp; ảnh BCH lưu độc lập, không thay đổi
  ảnh đại biểu gốc. Vẫn có thể chọn **Chỉnh / thay ảnh** để crop lại.
- Nút **Thêm ảnh / Sửa ảnh** tại mỗi dòng nhân sự cho phép thay ảnh
  trực tiếp mà không phải chỉnh sửa các thông tin khác.
- Ảnh xuất hiện tại danh sách trích ngang trên máy tính,
  thẻ nhân sự trên điện thoại và trong biểu mẫu thêm/sửa.
  Nếu chưa có ảnh, hiển thị hình người mặc định.

### Lưu trữ riêng tư và quyền xem ảnh

Migration: `supabase/upgrade-bch-photos-v9.sql`.
Bảng `bch_candidates` thêm `photo_path`. Ảnh JPEG được lưu trong
bucket **delegate-photos** hiện có (private), ở prefix riêng
`<congress_id>/bch/<candidate_id>.jpg`. Không tạo đường dẫn public.

API `GET /api/bch-candidates/[id]/photo` chỉ cho quản trị và thư ký
được phân quyền trong Đại hội; API PUT chỉ cho quản trị viên.
Định dạng bắt buộc là JPEG 600×800 tối đa 2 MB, server mã hóa lại
bằng sharp trước khi lưu. DB có CHECK bảo vệ đường dẫn ảnh theo
`congress_id` và `id`, tránh trỏ sang ảnh của đại hội khác.
Xóa nhân sự sẽ yêu cầu dọn ảnh đã lưu của nhân sự tương ứng.

Ảnh chỉ nằm trên website/Supabase Storage; **Excel hiện xuất 7 trường
trích ngang dạng văn bản, chưa nhúng ảnh vào từng ô**.
Đã triển khai migration v9 trên project pnxdxdagpeyqarucdphk.
