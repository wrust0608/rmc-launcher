# Biên bản thử nghiệm • 13/12/2026

## 0.1.7

- Đã kiểm tra 7.336 tệp sau khi khôi phục trong thư mục trống, gồm 2.260 tệp cơ sở và 5.076 tệp bổ sung. Giữ 308 JAR của modpack.
- Tái hiện lỗi ZipFS trên 0.1.5. Bản 0.1.7 chấp nhận chuỗi 120 tệp tạm hợp lệ và chặn tệp giả dạng, mod lạ, mod bị sửa hoặc bị xóa.
- Kiểm tra khôi phục TacticalImbuementsMod.badiff từ gói bổ sung và đối chiếu với ZIP gốc.
- Người dùng xác nhận game chạy tốt sau cập nhật. Chưa kiểm thử cài mới trên Windows sạch, đăng nhập Microsoft hoặc cập nhật tự động.

## Kết quả ban đầu trước các bản vá

Windows, Node.js 26.13.1. Dữ liệu từ ZIP đầy đủ Immersive Fight 4.2.9. Kho 1.316.567.550 byte, SHA-256 1D523338F0563331D60758E97FEF6B4B891E14455F48590D913F193667FA426C.

| Nội dung | Kết quả |
|---|---|
| Giải nén mới từ kho | 2.260 tệp, 308 JAR đối chiếu SHA-1 với nguồn đạt |
| JAR lạ, thiếu và sai | Một tệp lạ bị xoá, một tệp thiếu và một tệp giả thay thế được phục hồi đúng SHA-1 khi không dùng mạng. Chỉ thử trong bản sao |
| Thay đổi khi đang chạy | fs.watch phát hiện thay đổi và dừng tiến trình Node con. Chưa chạy với Java |
| Ba preset | Đạt kiểm tra khoảng nhìn, mô phỏng, đồ hoạ, hạt, FPS, biome, thực thể, heap, Voxy, Oculus, DH, Embeddium, Better Clouds. Giữ 273 dòng phím và âm thanh. Chưa đo FPS |
| Máy chủ | So sánh byte NBT đạt. Chưa kiểm tra Quick Play, FancyMenu, ping và kết nối thật |
| Tài khoản | Đạt UUID ngoại tuyến, chuyển và xoá bằng tài khoản giả lập. Chưa xác thực Microsoft, DPAPI thật và máy chủ |
| Giao diện | 266 khoá TOML trùng tên, ba thẻ, không có nút danh sách mod trong HTML. Chưa kiểm tra trực quan Electron và mọi màn hình trong game |
| Build | npm bị EACCES khi kết nối registry. Chưa xác minh phụ thuộc, tạo NSIS, chạy Fuses hay cập nhật |
| Việt hoá modpack | Hoãn theo chủ dự án |

Trước phát hành, thử trên Windows sạch bằng cả hai chế độ tài khoản. Kiểm tra tải Java và Forge, vào rmc.localto.net:2534, thoát rồi vào lại bằng nút Vào RMC. Lặp lại kiểm tra tệp lạ khi chơi, khởi động lại không mạng để kiểm tra khôi phục, chuyển từng preset, quan sát màn hình tải, menu chính, tạm dừng và các phím tắt. Kiểm tra bản nâng cấp giữ tài khoản và tuỳ chọn cá nhân. Ghi riêng kết quả thực tế trước khi đánh dấu đạt.
