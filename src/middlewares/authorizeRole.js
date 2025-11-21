import { StatusCodes } from "http-status-codes";
import ApiError from "~/utils/ApiError";

export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "UNAUTHORIZED!");
  }

  if (!roles.includes(req.user.role)) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Bạn không có quyền thực hiện hành động này."
    );
  }

  next();
};

