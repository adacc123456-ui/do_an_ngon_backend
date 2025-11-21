# Hướng dẫn cấu hình Email (Gmail)

## Vấn đề: Lỗi "Username and Password not accepted"

Gmail không còn cho phép dùng mật khẩu thường cho ứng dụng bên thứ ba. Bạn **bắt buộc** phải dùng **App Password**.

## Các bước thiết lập:

### 1. Bật 2-Step Verification
- Truy cập: https://myaccount.google.com/security
- Bật **2-Step Verification** (Xác minh 2 bước)

### 2. Tạo App Password
- Truy cập: https://myaccount.google.com/apppasswords
- Chọn **App**: "Mail"
- Chọn **Device**: "Other (Custom name)" → nhập "Food Delivery Backend"
- Click **Generate**
- Copy mật khẩu 16 ký tự (không có dấu cách)

### 3. Cập nhật file `.env`
```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx
```

**Lưu ý**: 
- `EMAIL_PASS` phải là App Password (16 ký tự), **KHÔNG phải** mật khẩu đăng nhập Gmail
- Không có dấu cách trong App Password khi paste vào `.env`

### 4. Restart server
Sau khi cập nhật `.env`, restart server:
```bash
npm run dev
```

## Kiểm tra

Thử gọi API quên mật khẩu hoặc đăng ký để xem email có được gửi không. Nếu vẫn lỗi, kiểm tra:
- App Password đã được copy đúng (không có dấu cách)
- 2-Step Verification đã bật
- `.env` đã được reload (restart server)

## Dịch vụ email khác

Nếu không dùng Gmail, có thể đổi trong `src/providers/emailProvider.js`:
- **Outlook/Hotmail**: `service: "Outlook365"`
- **Yahoo**: `service: "Yahoo"`
- **SMTP tùy chỉnh**: Cấu hình `host`, `port`, `secure` thay vì `service`

