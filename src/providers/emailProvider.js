const nodemailer = require("nodemailer");

/**
 * Cấu hình Gmail với App Password:
 * 1. Bật 2-Step Verification: https://myaccount.google.com/security
 * 2. Tạo App Password: https://myaccount.google.com/apppasswords
 * 3. Copy App Password (16 ký tự, không có dấu cách) vào .env EMAIL_PASS
 * 
 * Nếu không dùng Gmail, có thể đổi service và cấu hình tương ứng
 */
const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS // Phải là App Password, không phải mật khẩu thường
  }
});

// Hàm gửi email
const sendEmail = async (to, subject, text, html) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn(
      "⚠️  EMAIL_USER hoặc EMAIL_PASS chưa được cấu hình. Email sẽ không được gửi."
    );
    return { success: false, error: "Email not configured" };
  }

  const mailOptions = {
    from: `"Food Delivery" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Error sending email:", error.message);
    if (error.code === "EAUTH") {
      console.error(
        "💡 Hướng dẫn: Bạn cần dùng App Password từ Gmail, không phải mật khẩu thường.\n" +
        "   Xem: https://myaccount.google.com/apppasswords"
      );
    }
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;
