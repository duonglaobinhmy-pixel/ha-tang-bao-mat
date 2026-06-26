BÌNH MỸ SECURE PORTAL V4

1. Mục đích
- Cổng truy cập nội bộ miễn phí để mở 2 hệ thống đã có trên Tino:
  + n8n Automation
  + OpenClaw AI
- Không nhúng iframe vì n8n/OpenClaw có thể chặn kết nối nhúng.
- Sau login, hệ thống mở tab mới bằng nút truy cập.

2. Thông tin đăng nhập mặc định
- Username: admin
- Password: BinhMy@2026
- Security Code: vungoimora

3. Tính năng đã có
- Logo Bình Mỹ.
- Màu chủ đạo: #207F3E.
- Login 3 lớp: Username + Password + Security Code.
- Mật khẩu và code lưu dạng SHA-256 hash trong app.js.
- JWT-like session ký bằng SHA-256.
- Session hết hạn sau 30 phút.
- Auto logout nếu không hoạt động 10 phút.
- Sai 5 lần khóa 10 phút.
- Audit Log cục bộ:
  + Đăng nhập thành công
  + Đăng nhập thất bại
  + Mở hệ thống
  + Đăng xuất
  + Session hết hạn
- Có nút xuất audit log ra file JSON.

4. Cách deploy Cloudflare Pages miễn phí
- Giải nén file zip.
- Vào Cloudflare > Workers & Pages > Create > Pages.
- Chọn Upload assets.
- Upload thư mục binhmy_infra_secure_v4.
- Deploy.
- Sau khi deploy, gắn custom domain nếu cần, ví dụ:
  portal.binhmycare.vn

5. Tường lửa Cloudflare nên bật
- Always Use HTTPS: ON.
- Browser Integrity Check: ON.
- Bot Fight Mode: ON.
- WAF rule giới hạn theo quốc gia Việt Nam nếu cần.
- Rate limit đường dẫn portal nếu có gói hỗ trợ.
- Tốt nhất bật thêm Cloudflare Zero Trust Access để yêu cầu OTP email trước khi vào portal.

6. Lưu ý bảo mật quan trọng
- Đây là portal tĩnh, phù hợp làm cổng điều hướng miễn phí.
- Vì chạy hoàn toàn frontend nên không thể bảo mật tuyệt đối như backend/server-side.
- Không nên lưu dữ liệu nhạy cảm trong code frontend.
- Muốn bảo mật cao hơn, nên dùng Cloudflare Zero Trust hoặc backend login riêng.

7. Link hệ thống
- n8n: https://8web.io.vn/projects/ghIwAUg6MzhLEya3/workflows
- OpenClaw: https://binhmycare.tino.page/chat?session=main


BẢN V4.1:
- Sửa hash mật khẩu và mã bảo mật.
- Tự xóa trạng thái khóa cũ khi nâng từ bản v4 bị sai hash.
- Login đúng: admin / BinhMy@2026 / vungoimora
