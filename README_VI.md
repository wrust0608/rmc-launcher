# RMC Launcher • Hướng dẫn quản trị

## Cập nhật 0.1.7

Khi build lại, nhập mới từ ZIP gốc để lấy đủ hotai, global_packs, resources và minemenu. Không dùng lại thư mục pack-src đã nhập bằng script cũ nếu thiếu bốn thư mục này. Bộ cài NSIS 0.1.7 chứa sẵn cả rmc.pak và rmc-017.pak. Chỉ phát hành một tệp Setup x64 cho cả cài mới và nâng cấp. Quy trình nhập mới gộp tất cả trong rmc.pak. Bản 0.1.7 cung cấp cập nhật thủ công qua GitHub Releases.

## Trạng thái

Mã phát triển cho Windows x64. Nhánh gốc HeliosLauncher 2.2.1 tại 86e4316b963b54ff052be9ec80f316b8f842cf87. Giữ và điều chỉnh AuthManager, ConfigManager, bộ khoá ngôn ngữ và luồng OAuth của Helios. Thay phần phân phối từ xa bằng kho cục bộ, dùng @xmcl cho Minecraft và Forge. Giữ LICENSE.txt khi phân phối. MIT chỉ áp dụng cho mã thuộc phạm vi giấy phép đó.

## Chuẩn bị máy build

Cài Node.js 22.16 trở lên, npm và PowerShell 7. Dành chỗ cho ZIP con, thư mục nguồn, kho nén, bản sao kiểm thử và bộ cài. Đặt ZIP nguyên gốc tại đường dẫn mặc định trong scripts/import.ps1. Nếu dùng đường dẫn khác, chạy bước nhập thủ công trước.

Trong rmc.json giữ ALLOW_OFFLINE bằng true để dùng cả hai loại tài khoản. Điền AZURE_CLIENT_ID bằng Application (client) ID công khai của ứng dụng Microsoft đã được cấp quyền Minecraft của RMC. Không đưa client secret, mật khẩu hoặc token vào mã. Dùng chuyển hướng https://login.microsoftonline.com/common/oauth2/nativeclient và tài khoản Microsoft cá nhân. Xem [hướng dẫn gốc](https://github.com/dscalzi/HeliosLauncher/blob/master/docs/MicrosoftAuth.md). Nếu để trống ID, giao diện báo thiếu cấu hình khi chọn Microsoft. Đăng xuất xoá hồ sơ cục bộ. Tên ngoại tuyến không xác minh quyền sở hữu tài khoản. Việc vào máy chủ phụ thuộc chính sách xác thực của máy chủ.

Nhấp BUILD_RMC.cmd để nhập gói nếu cần, cài thư viện, tạo kho, kiểm thử và build NSIS. Cũng có thể chạy lần lượt từ gốc dự án trong PowerShell 7.

```powershell
pwsh -File scripts/import.ps1 -Source 'D:\Downloads\Compressed\沉浸战斗V4.2.9.zip'
npm.cmd install
npm.cmd run pack
npm.cmd test
npm.cmd start
npm.cmd run dist:win
```

Bước nhập chỉ dùng khi chưa có work/pack-src. Máy build cần kết nối npm và GitHub. Sau lần cài thành công, rà soát và lưu package-lock.json cho các lần npm ci kế tiếp. Bản thử chưa ký. BUILD_RMC.cmd tắt tự tìm chứng thư. Không cấu hình CSC_LINK trên máy build thử.

## Nội dung và cập nhật

- Khi thay gói, đổi tên work/pack-src cũ để dự phòng, cập nhật tên ZIP con và tên instance trong scripts/import.ps1 nếu thay phiên bản. Chạy lại nhập và kiểm tra cấu hình FancyMenu v2, shader, danh sách tệp. Không thay đổi nội dung JAR.
- scripts/pack.js tạo payload/rmc.pak gồm các khối độc lập và manifest.local.json chứa path, SHA-1, size, offset, length và cờ nén. Hai tệp phải cùng phiên bản. Kho hiện tại nhúng qua extraResources. Khi vượt ngưỡng 1,85 GB, script chặn build để tránh tạo bộ cài quá lớn. Chưa có quy trình phát hành kho rời.
- Bản dịch theo yêu cầu đang hoãn. Khi được chốt, đặt gói hoàn chỉnh work/RMC-VietHoa.zip gồm pack.mcmeta cho 1.20.1, assets, ghi công Việt hoá bởi RMC – rmc.localto.net và LICENSE-VIETHOA.txt theo CC BY-NC-ND 4.0 cho phần được phép. Chạy lại build. Launcher tự thêm gói cuối danh sách resourcePacks. Không đưa dữ liệu server vào ZIP client.
- Lần đầu chơi cần mạng tải Temurin 17, Minecraft, tài nguyên Mojang và Forge. Thư mục dữ liệu là %APPDATA%\.rmclauncher. Nếu cài thư viện bị hỏng, đóng game và đổi tên tệp common\1.20.1-47.4.6.ready để chạy lại bước cài.
- Trước khi chơi, tệp ngoài danh mục trong mods của instance riêng sẽ bị xoá. Không dùng thư mục này lưu dữ liệu cá nhân. Các cấu hình người dùng đã có được giữ, trừ bố cục FancyMenu và các khoá preset. Cập nhật cấu hình khác cần kiểm tra chuyển đổi riêng. Không tự ghi đè toàn bộ options.txt.
- Kiểm tra lúc khởi động, giám sát thư mục và ẩn nút là biện pháp phía máy khách. Máy chủ phải tự thực thi quy tắc truy cập. Ứng dụng không ngăn phiên bản Minecraft khác hoặc tất cả đường dẫn trong mod bên thứ ba.

## Phát hành

Tăng version trong package.json, chạy BUILD_RMC.cmd và nghiệm thu theo TESTS.md trên máy sạch. Xác minh quyền phân phối từng thành phần trước khi đưa bộ cài lên mạng. Tạo GitHub Release tại wrust0608/rmc-launcher với thẻ v tương ứng, đính kèm duy nhất bộ cài Setup x64 và ghi SHA-256 trong nội dung Release. Ứng dụng kiểm tra bản mới và mở trang phát hành trong Giới thiệu để người chơi tải bản đầy đủ. Build không tự phát hành. Không commit work, payload, manifest, dist, JAR, thông tin tài khoản hoặc chứng thư.
