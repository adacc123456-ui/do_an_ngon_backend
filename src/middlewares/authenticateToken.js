import { env } from "~/config/environment";
import ApiError from "~/utils/ApiError";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";

// Định nghĩa một middleware để xác thực access token
const authenticateToken = (req, res, next) => {
  // Lấy access token từ header
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  // console.log(token);
  // Nếu không có token, trả về lỗi 401 (Unauthorized)
  if (token == null) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "UNAUTHORIZED!");
  }

  // Nếu có token, giải mã token và xác thực
  jwt.verify(token, env.ACCESS_TOKEN_SECRET_SIGNATURE, (err, decoded) => {
    // Nếu xảy ra lỗi hoặc token không hợp lệ, trả về lỗi 403 (Forbidden)
    if (err) {
      if (err.name === "JsonWebTokenError") {
        // Token không hợp lệ (ví dụ: bị thay đổi hoặc không phải là JWT hợp lệ).
        // Token không có chữ ký hợp lệ.
        // Token sử dụng thuật toán khác với thuật toán được chỉ định trong quá trình xác minh.
        throw new ApiError(
          StatusCodes.UNAUTHORIZED,
          "AccessToken không hợp lệ!"
        );
      }

      if (err.name === "TokenExpiredError") {
        throw new ApiError(
          StatusCodes.UNAUTHORIZED,
          "Không xác định được người dùng!"
        );
      }
    }

    // Nếu token hợp lệ, tiếp tục xử lý yêu cầu
    const userId = decoded.sub || decoded.id;
    if (!userId) {
      throw new ApiError(
        StatusCodes.UNAUTHORIZED,
        "Token không chứa thông tin người dùng."
      );
    }

    req.user = {
      id: userId,
      role: decoded.role || "user",
      email: decoded.email
    };
    next();
  });
};
const deletetoken = (req) => {
  delete req.user;
};
export const AuthenticateToken = {
  authenticateToken,
  deletetoken
};
