import { StatusCodes } from "http-status-codes";
import { authService } from "~/services/authService";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  requestVerificationSchema,
  verifyEmailSchema
} from "~/validations/authValidation";

const register = async (req, res, next) => {
  try {
    const payload = await registerSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const result = await authService.register(payload);
    
    // Nếu cần xác minh email, trả về message khác
    if (result.requiresVerification) {
      res.status(StatusCodes.OK).json({
        message: result.message || "Vui lòng kiểm tra email để xác minh tài khoản.",
        data: {
          email: result.email,
          requiresVerification: true
        }
      });
    } else {
      res.status(StatusCodes.CREATED).json({
        message: "Đăng ký tài khoản thành công.",
        data: result
      });
    }
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const payload = await loginSchema.validateAsync(
      {
        identifier: req.body.identifier || req.body.email || req.body.phone,
        password: req.body.password
      },
      { abortEarly: false }
    );
    const result = await authService.login(payload);
    res.status(StatusCodes.OK).json({
      message: "Đăng nhập thành công.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const payload = await refreshSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const result = await authService.refreshToken(payload.refreshToken);
    res.status(StatusCodes.OK).json({
      message: "Làm mới phiên đăng nhập thành công.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user?.id);
    res.status(StatusCodes.OK).json({
      message: "Đăng xuất thành công."
    });
  } catch (error) {
    next(error);
  }
};

const requestPasswordReset = async (req, res, next) => {
  try {
    const payload = await forgotPasswordSchema.validateAsync(req.body, {
      abortEarly: false
    });
    await authService.requestPasswordReset(payload);
    res.status(StatusCodes.OK).json({
      message: "Nếu email tồn tại, hệ thống đã gửi mã đặt lại mật khẩu."
    });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const payload = await resetPasswordSchema.validateAsync(req.body, {
      abortEarly: false
    });
    await authService.resetPassword(payload);
    res.status(StatusCodes.OK).json({
      message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại."
    });
  } catch (error) {
    next(error);
  }
};

const requestEmailVerification = async (req, res, next) => {
  try {
    const payload = await requestVerificationSchema.validateAsync(req.body, {
      abortEarly: false
    });
    await authService.requestEmailVerification(payload);
    res.status(StatusCodes.OK).json({
      message: "Mã xác minh đã được gửi tới email của bạn."
    });
  } catch (error) {
    next(error);
  }
};

const confirmEmailVerification = async (req, res, next) => {
  try {
    const payload = await verifyEmailSchema.validateAsync(req.body, {
      abortEarly: false
    });
    const result = await authService.verifyEmailCode(payload);
    
    // Nếu có user và tokens (đăng ký mới), trả về chúng
    if (result.user && result.tokens) {
      res.status(StatusCodes.OK).json({
        message: result.message || "Xác minh email thành công. Tài khoản đã được tạo.",
        data: {
          user: result.user,
          tokens: result.tokens
        }
      });
    } else {
      res.status(StatusCodes.OK).json({
        message: result.message || "Xác minh email thành công.",
        data: result.user ? { user: result.user } : {}
      });
    }
  } catch (error) {
    next(error);
  }
};

export const authController = {
  register,
  login,
  refreshToken,
  logout,
  requestPasswordReset,
  resetPassword,
  requestEmailVerification,
  confirmEmailVerification
};

