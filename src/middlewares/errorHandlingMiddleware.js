/* eslint-disable no-unused-vars */
import { StatusCodes } from "http-status-codes";

import { env } from "~/config/environment";

// Middleware xử lý lỗi tập trung trong ứng dụng Back-end NodeJS (ExpressJS)
export const errorHandlingMiddleware = (err, req, res, next) => {
  // Thiếu statusCode thì mặc định statusCode la 500 INTERNAL_SERVER_ERROR
  if (!err.statusCode) err.statusCode = StatusCodes.INTERNAL_SERVER_ERROR;

  const responseError = {
    status: err.statusCode,
    message: err.message || StatusCodes[err.statusCode] // Nếu lỗi mà không có message thì lấy ReasonPhrases chuẩn theo mã Status Code
  };

  if (err.isJoi && err.details) {
    responseError.status = StatusCodes.BAD_REQUEST;
    responseError.message = "Dữ liệu không hợp lệ.";
    responseError.errors = err.details.map((detail) => ({
      message: detail.message,
      path: detail.path.join("."),
      type: detail.type
    }));
  }

  // Log stack trace ra server console (chỉ trong dev mode để debug)
  if (env.BUILD_MODE === "dev") {
    console.error("❌ Error Stack:", err.stack);
    console.error("❌ Request:", req.method, req.originalUrl);
    if (req.user) {
      console.error("❌ User ID:", req.user.id);
    }
  }

  // KHÔNG BAO GIỜ trả stack trace cho client (bảo mật)
  // Chỉ trả về message và status code

  // Trả responseError về phía Front-end
  res.status(responseError.status).json(responseError);
};
