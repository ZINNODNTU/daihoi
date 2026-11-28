# Tài liệu dự án Đại hội số

> **Mục lục chính thức — cập nhật 11/11/2026.** Bắt đầu từ trang này khi phát triển, cấu hình hoặc vận hành hệ thống. Những tài liệu trong `lich-su/` là bản ghi phiên bản cũ, không phải hướng dẫn triển khai hiện hành.

Đại hội số là nền tảng điều hành nhiều Đại hội Đoàn/Hội với **Next.js, Supabase, Google Drive** và Vercel (khi triển khai). Phần tài liệu được tổ chức theo **mục đích sử dụng**, không chỉ theo mốc phiên bản.

## Giám sát người truy cập, sức khỏe và sự cố hệ thống (28/11/2026)

- [Giám sát online gần thời gian thực V90](huong-dan/GIAM-SAT-GAN-THOI-GIAN-THUC-V90.md): tối ưu heartbeat 32–40 giây, dashboard 10 giây, nhận diện tab ẩn/đóng và TTL 75 giây; không cần migration để chạy production, có bản SQL tùy chọn.
- [Danh sách tài khoản online và biểu đồ trực tiếp V89](huong-dan/GIAM-SAT-TAI-KHOAN-ONLINE-V89.md): ai đang truy cập, lọc theo Đại hội/nhóm quyền, phiên trình duyệt và thời điểm truy cập, chỉ trong phạm vi quản trị được phép.
- [Trung tâm giám sát V85](huong-dan/GIAM-SAT-TRUY-CAP-V85.md): bộ đếm người trực tuyến và đang tương tác, báo cáo truy cập theo ngày, sự cố 24 giờ, phân quyền Admin/BTC; hướng dẫn migration, bảo mật, đối chiếu các repository mã nguồn mở và kiểm thử trước production.

## Xóa đại biểu, tài khoản và xem trước ảnh nguồn (15/11/2026)

- [Quản lý xóa đại biểu / xóa tài khoản / liên kết ảnh V88](huong-dan/XOA-DAI-BIEU-TAI-KHOAN-ANH-LIEN-KET-V88.md): hai thao tác xóa riêng có xác nhận mã, bảo toàn điểm danh và tài khoản ở Đại hội khác; chỉ gợi ý ảnh nguồn thật sự khớp và hiển thị ảnh xem trước kèm thông tin nguồn.

## Dùng lại ảnh đại biểu theo MSSV giữa các Đại hội (15/11/2026)

- [Liên kết ảnh đại biểu V87](huong-dan/LIEN-KET-ANH-DAI-BIEU-V87.md): BTC chọn ảnh đã có ở Đại hội khác cho hồ sơ cùng MSSV và định danh khớp; chỉ liên kết đường dẫn, không tải bản sao mới lên Supabase, có kiểm soát quyền truy cập nguồn/đích.

## Ảnh đại biểu mặc định theo loại Đại hội (15/11/2026)

- [Ảnh đại biểu mặc định V86](huong-dan/ANH-DAI-BIEU-MAC-DINH-DOAN-HOI-V86.md): chưa có ảnh chân dung sẽ hiển thị đúng logo Đoàn/Hội; không upload ảnh giả hay làm thay đổi Supabase, dùng chung cho thẻ, quản lý và điểm danh.

## Tiêu đề Đại hội Đoàn/Hội (15/11/2026)

- [Tiêu đề Đại hội và thẻ đại biểu V85](huong-dan/TIEU-DE-DAI-HOI-DOAN-HOI-V85.md): tiêu đề mặc định theo loại Đoàn/Hội, BTC chỉ nhập tên đơn vị/kỳ Đại hội; thẻ online và bản in hiện hai dòng, tương thích tên Đại hội cũ, không cần migration.

## Công bố BCH khóa mới (15/11/2026)

- [BCH khóa mới V84](huong-dan/BCH-KHOA-MOI-V84.md): BTC công bố đúng N ủy viên từ dữ liệu ứng viên và kiểm phiếu gốc; lưu ID và thời điểm trên bản ghi Đại hội, không tạo bảng mới; đại biểu và khách xem flashcard sau công bố.

## Nhập hồ sơ đại biểu theo mẫu Nam/Nữ (15/11/2026)

- [Mẫu nhập hồ sơ đại biểu V78](huong-dan/MAU-NHAP-HO-SO-DAI-BIEU-V78.md): mẫu Excel 8 cột với ngày sinh NAM/NỮ, Chức vụ/Đơn vị riêng và Loại đại biểu (Chính thức/Dự khuyết/Khách mời); không cần migration Supabase mới.

## Cập nhật tài khoản và chế độ khách (14/11/2026)

- [Tài khoản quản trị chính BTC V65](huong-dan/TAI-KHOAN-BTC-CHINH-V65.md): một tài khoản quản trị cho mỗi Đại hội, một cổng đăng nhập, RBAC nhân sự BTC.
- [Đóng vai tài khoản thực V72](huong-dan/DONG-VAI-TAI-KHOAN-V72.md): Super Admin đóng vai tài khoản BTC/đại biểu với phiên Auth thực, thao tác theo RBAC, lưu nhật ký và khôi phục phiên quản trị an toàn.
- [Thư viện ảnh & thanh bên Admin V73](huong-dan/THU-VIEN-ANH-VA-THANH-BEN-ADMIN-V73.md): một cây media trong Storage, giữ tương thích ảnh cũ, danh mục ảnh theo Đại hội và menu quản trị thống nhất.
- [Tốc độ tải trang V74](huong-dan/TOI-UU-TOC-DO-TAI-TRANG-V74.md): lazy-load tab BCH, cache xác thực theo request, skeleton trang và lộ trình đo Web Vitals.
- [Tải dữ liệu & điểm danh Realtime V75](huong-dan/PERFORMANCE-REALTIME-V75.md): tải nhân sự BCH theo tab, phân trang Supabase thực và giảm snapshot điểm danh an toàn.
- [Chế độ khách công khai V67](huong-dan/CHE-DO-KHACH-CONG-KHAI-V67.md): chỉ xem Đại hội đang diễn ra, không cần đăng nhập hoặc mã; phân biệt với đại biểu khách mời có quyền ghế/điểm danh.
- [Cơ chế khách dùng mã V66 (lịch sử)](huong-dan/CHE-DO-KHACH-DAI-HOI-V66.md): chỉ để tra cứu phiên bản cũ, không áp dụng cho giao diện hiện hành.

## Đọc theo nhu cầu

| Bạn cần làm gì? | Tài liệu chính |
| --- | --- |
| Cài đặt/chạy hệ thống và triển khai | [Quy trình triển khai](huong-dan/QUY-TRINH-TRIEN-KHAI.md) |
| **Checklist phát hành Vercel + Supabase, trạng thái migration live (10/11/2026)** | [Chuẩn bị production V31](huong-dan/CHUAN-BI-PRODUCTION-VERCEL-SUPABASE-V31.md) |
| **Tối ưu 200 đại biểu đồng thời, cache an toàn, giới hạn Auth và favicon Đoàn** | [Vận hành tải đồng thời V32](huong-dan/TOI-UU-200-DAI-BIEU-V32.md) |
| Chuẩn bị cơ sở dữ liệu, phân quyền | [Checklist Supabase và các migration](huong-dan/SUPABASE-SETUP.md) |
| Hiểu nghiệp vụ Đại hội và giới hạn sản phẩm | [Nghiệp vụ Đại hội số](nghiep-vu/NGHIEP-VU-DAI-HOI.md) |
| **Công bố tài liệu lên cổng đại biểu, quyền Google Drive và trạng thái nội bộ (V35)** | [Đồng bộ tài liệu V35](huong-dan/DONG-BO-TAI-LIEU-DAI-BIEU-V35.md) |
| **Nhật ký lỗi kỹ thuật cho quản trị viên, cảnh báo và phân quyền (V36)** | [System Logs V36](huong-dan/NHAT-KY-HE-THONG-V36.md) — cần migration V36 |
| **Gom nhóm lỗi, theo dõi tái phát và bắt exception tự động (V37)** | [Error & Incident Monitoring V37](huong-dan/ERROR-INCIDENT-MONITORING-V37.md) — cần migration V36 trước V37 |
| **Đưa System Logs vào production (V38)** | [Checklist kích hoạt V38](huong-dan/KICH-HOAT-SYSTEM-LOGS-V38.md) — backup, SQL, Vercel và smoke test |
| **Sửa hồ sơ đại biểu, xuất mật khẩu sau reset, kéo thả BCH và log thao tác admin (V39)** | [Bản vá quản trị V39](huong-dan/BAN-VA-QUAN-TRI-V39.md) — cần migration V39 và các migration log V36/V37 |
| **Biểu đồ log, lọc theo Request ID, xuất CSV và quản lý/xóa/sắp xếp tài liệu V43–V44** | [Observability & Document Management V44](huong-dan/OBSERVABILITY-VA-TAI-LIEU-V44.md) — cần migration V43 cho tài liệu |
| **Đồng bộ sơ đồ theo phiên, reset chọn phần dữ liệu và xóa cả Đại hội (V46)** | [Hướng dẫn V46](huong-dan/DONG-BO-SO-DO-RESET-DAI-HOI-V46.md) — cần migration V45 rồi V46; chỉ Super Admin |
| **Nhập kết quả kiểm phiếu BCH Đại hội Đoàn (V47)** | [Kết quả kiểm phiếu BCH V47](huong-dan/KET-QUA-KIEM-PHIEU-BCH-V47.md) — cần migration V47 trước khi nhập số phiếu |
| **Tài khoản BTC riêng biệt theo Đại hội, không trộn đại biểu hoặc trùng BTC (V45)** | [Tài khoản BTC riêng V45](huong-dan/TAI-KHOAN-BTC-RIENG-V45.md) — cần migration V45 |\n| Điều hành điểm danh và mã QR | [QR theo phiên và barcode](tinh-nang/diem-danh/DIEM-DANH-QR-PHIEN-VA-BARCODE.md) |
| Trình chiếu realtime, hàng chờ, tối ưu ảnh và dữ liệu đại biểu | [Tối ưu realtime và hiệu năng V19](huong-dan/TOI-UU-HIEU-NANG-REALTIME-V19.md) |
| **Một tài khoản nhiều Đại hội, tự đổi ảnh/hồ sơ và khách mời** | [Hướng dẫn tài khoản và khách mời V20](huong-dan/TAI-KHOAN-DA-DAI-HOI-KHACH-MOI-V20.md) |
| **Trải nghiệm điện thoại cổng đại biểu và khách mời** | [Mobile UX V22](huong-dan/TOI-UU-MOBILE-CONG-DAI-BIEU-V22.md) |
| **Sửa lỗi lưu thông tin hồ sơ đại biểu trên điện thoại** | [Khắc phục API hồ sơ V24](huong-dan/SUA-LOI-CAP-NHAT-HO-SO-V24.md) |
| **Chọn Đại hội trước, hồ sơ cá nhân chung, lịch sử điểm danh toàn bộ** | [Hướng dẫn V25](huong-dan/MOT-NGUOI-NHIEU-DAI-HOI-V25.md) |
| Thiết kế màn hình điểm danh V16 (bố cục gốc) | [Màn hình điểm danh V16](tinh-nang/diem-danh/MAN-HINH-DIEM-DANH-V16.md) |
| Xây dựng sơ đồ ghế và nhập Excel | [Seating Grid Canvas](tinh-nang/cho-ngoi/SEATING-GRID-CANVAS.md) |
| **Tạo sơ đồ ghế một lần, dùng lại ở nhiều Đại hội** | [Sao chép liên Đại hội và thư viện mẫu V26](huong-dan/TAI-SU-DUNG-SO-DO-GHE-V26.md) |
| **Quản lý/xóa sơ đồ, Excel tài khoản, reset mặc định, chọn Đại hội mobile** | [Chuẩn hóa admin và mobile V27](huong-dan/CHUAN-HOA-ADMIN-DAI-BIEU-MOBILE-V27.md) |
| **Đánh số ghế theo hàng, bỏ qua lối đi/ô trống** | [Hướng dẫn V28](huong-dan/DANH-SO-GHE-THEO-HANG-V28.md) |
| **Đồng bộ sơ đồ điểm danh, bỏ mã ghế nổi và chọn logo Hội/Đoàn theo Đại hội** | [Hướng dẫn V29](huong-dan/SO-DO-DIEM-DANH-LOGO-V29.md) |
| Quản lý thông tin, ảnh đại biểu | [Ảnh đại biểu](tinh-nang/dai-bieu/DAI-BIEU-ANH.md) |
| Thống kê giới tính, ngày sinh của người điểm danh | [Phân tích chất lượng đại biểu V15](tinh-nang/dai-bieu/PHAN-TICH-CHAT-LUONG-DAI-BIEU-V15.md) |
| Nhân sự BCH và ảnh hồ sơ | [Danh sách trích ngang BCH](tinh-nang/nhan-su/NHAN-SU-BCH.md) |
| **Đồng bộ sơ đồ ghế V34 — sửa hàng F, lối đi và số ghế đại biểu** | [Đồng bộ sơ đồ V34](huong-dan/DONG-BO-SO-DO-GHE-V34.md) |
| **Giao diện Editorial V33 — nghiên cứu repo UI, trang chủ và dashboard** | [Hướng dẫn thiết kế V33](huong-dan/GIAO-DIEN-EDITORIAL-V33.md) |
| Thiết kế trên điện thoại và máy tính | [Responsive UI](giao-dien/RESPONSIVE-UI.md) |
| Nhận diện thương hiệu | [Giao diện hiện hành](giao-dien/GIAO-DIEN-HIEN-HANH.md) |
| Tra cứu thiết kế/giải pháp của các bản cũ | [Lịch sử phiên bản](lich-su/README.md) và [bản lưu README gốc](lich-su/README-GOC-2026-11-09.md) |

| **Chuẩn hóa vòng đời ảnh đại biểu/BCH V51 — chống trùng, nén, phân quyền, kiểm toán Storage** | [Hướng dẫn lưu ảnh V51](huong-dan/LUU-TRU-ANH-DAI-HOI-V51.md) — không cần migration, chỉ xóa thumbnail tái tạo được. |
| **Giao diện điểm danh đại biểu và thẻ sáng theo logo Đoàn/Hội V53** | [Hướng dẫn giao diện V53](huong-dan/GIAO-DIEN-DIEM-DANH-DAI-BIEU-V53.md) — tối ưu QR trên di động, nhận diện từng Đại hội và chế độ in thẻ. |
| **Bộ chọn Đại hội rõ chữ, điểm danh gọn và in đúng một thẻ V54** | [Hướng dẫn V54](huong-dan/DIEM-DANH-VA-IN-THE-DAI-BIEU-V54.md) — trang in A4 dọc riêng, không lẫn nội dung cổng đại biểu. |

| **Phân quyền BTC và chẩn đoán kết quả phiếu BCH V55** | [Hướng dẫn V55](huong-dan/BCH-PHAN-QUYEN-V55.md) — ma trận quyền theo vai trò; xác minh thiếu migration V47 trên Supabase của dự án. |

| **Kiểm phiếu BCH V56 — nhập trực tiếp số phiếu và tỷ lệ, không lẫn phân quyền BTC** | [Hướng dẫn V56](huong-dan/CHUC-NANG-KIEM-PHIEU-BCH-V56.md) — mỗi ứng cử viên có nút lưu riêng, bảo vệ dữ liệu nhân sự và kết quả. |

| **V57 — Phân quyền theo từng tài khoản BTC và một tổng phiếu BCH dùng chung** | [Hướng dẫn V57](huong-dan/PHAN-QUYEN-TAI-KHOAN-TONG-PHIEU-CHUNG-V57.md) — bật/tắt quyền từng người; lưu tổng phiếu một lần và tự tính % cho mọi ứng viên. |

| **V58 — Tách sổ kiểm phiếu BCH và phân quyền từng tài khoản BTC theo nghiệp vụ** | [Sổ kiểm phiếu & phân quyền V58](huong-dan/SO-KIEM-PHIEU-VA-PHAN-QUYEN-TAI-KHOAN-V58.md) — sửa lỗi lưu tổng phiếu V57, quyền xem/nhập phiếu riêng, batch quyền có audit giao dịch. |

| **V59 — Liên kết ảnh thẻ giữa các Đại hội và xuất Excel tất cả/đã chọn** | [Ảnh thẻ & chuyển danh sách liên Đại hội V59](huong-dan/ANH-THE-VA-CHUYEN-DAI-BIEU-LIEN-DAI-HOI-V59.md) — sửa ảnh thẻ Hội Sinh viên dùng chung tài khoản, xuất đúng mẫu để nhập Đại hội khác, bỏ qua MSSV trùng. |

| **V60 — RBAC toàn bộ tài khoản và nhóm quyền theo Đại hội** | [Hướng dẫn RBAC V60](huong-dan/RBAC-TOAN-HE-THONG-V60.md) — phân quyền theo vai trò, nhóm và từng tài khoản; migration đã áp dụng trên Supabase production ngày 12/11/2026. |
| **V61 — Admin xem đúng giao diện thực tế của đại biểu** | Sử dụng chung các trang cổng đại biểu, giữ nguyên phiên Admin và khóa thao tác ghi trong chế độ xem hộ. |

| **V62 — Nhập phiếu thuận/ngược, xếp theo % cao nhất và ra mắt BCH khóa mới** | [Hướng dẫn kiểm phiếu V62](huong-dan/PHIEU-THUAN-NGUOC-RA-MAT-BCH-V62.md) — chọn đúng N người, cảnh báo đồng phiếu và trình chiếu nhân sự; không cần migration mới. |

| **V63 — Sidebar quản trị chuyên nghiệp** | [Chuẩn hóa thanh bên V63](huong-dan/THANH-BEN-QUAN-TRI-V63.md) — nhóm nghiệp vụ, thu gọn desktop, tìm kiếm, mobile drawer, bảo toàn RBAC. |
| **V64 — Thẻ khách mời, nhân sự BCH và thống kê đại biểu** | [Khách mời & thống kê V64](huong-dan/KHACH-MOI-THE-BCH-THONG-KE-V64.md) — cấp thẻ/ảnh/BCH cho khách mời, loại khỏi phân tích chất lượng, cần chạy SQL tương thích RBAC nhóm guest cũ. |

## Cấu trúc thư mục

```text
docs/
├── README.md                   # Mục lục chính thức và trạng thái
├── QUY-UOC.md                 # Quy tắc quản lý tài liệu
├── huong-dan/                 # Setup, migration, deploy, vận hành
│   ├── QUY-TRINH-TRIEN-KHAI.md
│   └── SUPABASE-SETUP.md
├── nghiep-vu/                 # Quy tắc nghiệp vụ
├── tinh-nang/                 # Chức năng theo phân hệ
│   ├── dai-bieu/
│   ├── diem-danh/
│   ├── cho-ngoi/
│   ├── nhan-su/
│   └── tai-lieu/
├── giao-dien/                 # UI, nhận diện, responsive
└── lich-su/                   # Bản cũ: V2–V17, không dùng làm cấu hình chính
```

## Phiên bản và trạng thái

| Lĩnh vực | Tài liệu ưu tiên | Lưu ý |
| --- | --- | --- |
| Google Drive | **V35** | Đã xác minh dữ liệu thật: công bố một tài liệu thuộc Đại hội Hội Sinh viên bằng Google Apps Script và Supabase thành công (10/11/2026); Vercel production chưa được xác minh. Xem hướng dẫn V35 và [cấu hình nền V18](tinh-nang/tai-lieu/GOOGLE-DRIVE-LINKS-V18.md). |
| Màn hình điểm danh | **V19** | Realtime theo lượt với hàng chờ FIFO; migration V19 và cấu hình production cần kiểm chứng trên Supabase. |
| Thống kê đại biểu | **V15** | Chỉ phân tích người đã điểm danh; cần migration V15 trên Supabase. |
| Cổng đại biểu / Khách mời | **V22** | Bổ sung tối ưu điện thoại trên V20: thao tác nhanh, lọc tài liệu/BCH/lịch sử theo Đại hội, quét QR và sơ đồ ghế. Đã build local, chưa thử thực tế trên điện thoại bằng tài khoản thật. |
| Sơ đồ ghế | Canvas V6 + điểm danh V10 | Kiểm tra migration thực tế; sơ đồ v4 là tài liệu lịch sử. |

**Phân biệt bắt buộc:** “Đã có trong mã nguồn” khác với “đã áp dụng migration trên database”, “đã cấp quyền Google Drive” và “đã triển khai Vercel”. Khi không có kiểm thử xác nhận trực tiếp, ghi **chưa xác minh**, không suy đoán là đã sẵn sàng.

## Kiểm tra trước khi vận hành thật

1. Chạy `npm ci`, `npm run lint`, `npm run build`, `node --test tests/*.test.mjs`.
2. Chạy `npm run readiness` để kiểm tra một phần cấu hình (không xác nhận migration, quyền RLS thực tế hoặc Google Drive upload).
3. Theo [checklist Supabase](huong-dan/SUPABASE-SETUP.md), kiểm tra vai trò BTC/đại biểu bằng tài khoản thật.
4. Với tài liệu: upload một file từ website, **bật công bố**, đăng nhập đại biểu và mở link Google Drive; thử cả thu hồi quyền.
5. Thử trình chiếu, điểm danh QR và sơ đồ ghế bằng 2 thiết bị thật, đồng thời đánh giá Wi-Fi hội trường và quy trình dự phòng.

## Đóng góp và cập nhật

Xem [Quy ước tài liệu](QUY-UOC.md). Mỗi tính năng nên có **một hướng dẫn hiện hành rõ ràng**; phiên bản cũ đưa vào `lich-su/`, ghi rõ ràng về thay đổi schema, biến môi trường và giới hạn triển khai. Không đưa bất kỳ khóa bí mật, refresh token, tài khoản hoặc tệp `.env.local` nào vào Git.

- [README mã nguồn ở thư mục gốc](../README.md)
- [Mã Apps Script lưu tài liệu](../scripts/google-drive-bridge/Code.gs)
- [Migration Supabase](../supabase/schema.sql)