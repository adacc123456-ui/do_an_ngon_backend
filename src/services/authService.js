import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import ms from "ms";
import crypto from "crypto";
import { StatusCodes } from "http-status-codes";
import { env } from "~/config/environment";
import ApiError from "~/utils/ApiError";
import { userModel } from "~/models/userModel";
import { restaurantModel } from "~/models/restaurantModel";
import { RedisClient } from "~/providers/redisProvider";
import { slugify } from "~/utils/formatters";

const sendEmail = require("~/providers/emailProvider");

const getAccessSecret = () =>
  env.ACCESS_TOKEN_SECRET_SIGNATURE || "ACCESS_TOKEN_FALLBACK_SECRET";
const getRefreshSecret = () =>
  env.REFRESH_TOKEN_SECRET_SIGNATURE || "REFRESH_TOKEN_FALLBACK_SECRET";
const getVerificationTTL = () =>
  Number(env.VERIFICATION_CODE_LIFETIME) || 300;

const PASSWORD_RESET_PREFIX = "password_reset";
const EMAIL_VERIFICATION_PREFIX = "email_verify";
const REGISTRATION_PENDING_PREFIX = "registration_pending";
const COOLDOWN_SECONDS = 60;

const parseExpiration = (value, defaultMs) => {
  try {
    return ms(value);
  } catch (error) {
    return defaultMs;
  }
};

const buildTokens = async (user) => {
  const accessLifetime =
    parseExpiration(env.ACCESS_TOKEN_LIFETIME, 15 * 60 * 1000) ||
    15 * 60 * 1000;
  const refreshLifetime =
    parseExpiration(env.REFRESH_TOKEN_LIFETIME, 30 * 24 * 60 * 60 * 1000) ||
    30 * 24 * 60 * 60 * 1000;

  const payload = {
    sub: user._id.toString(),
    role: user.role,
    email: user.email
  };

  const accessToken = jwt.sign(payload, getAccessSecret(), {
    expiresIn: env.ACCESS_TOKEN_LIFETIME || "15m"
  });

  const refreshToken = jwt.sign(
    { ...payload, type: "refresh" },
    getRefreshSecret(),
    { expiresIn: env.REFRESH_TOKEN_LIFETIME || "30d" }
  );

  const accessExpires = new Date(Date.now() + accessLifetime);
  const refreshExpires = new Date(Date.now() + refreshLifetime);

  await userModel.updateTokens(user._id, {
    accessToken,
    accessExpires,
    refreshToken,
    refreshExpires
  });

  return {
    accessToken,
    refreshToken,
    accessExpires,
    refreshExpires
  };
};

const generateNumericCode = (length = 6) => {
  const digits = "0123456789";
  let code = "";
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i += 1) {
    code += digits[randomBytes[i] % digits.length];
  }
  return code;
};

const buildRedisKey = (prefix, identifier) => `${prefix}:${identifier}`;
const buildCooldownKey = (prefix, identifier) =>
  `${prefix}:${identifier}:cooldown`;

const startCooldown = async (prefix, identifier) => {
  const key = buildCooldownKey(prefix, identifier);
  await RedisClient.setValue(key, Date.now().toString(), COOLDOWN_SECONDS);
};

const ensureCooldown = async (prefix, identifier) => {
  const key = buildCooldownKey(prefix, identifier);
  const existing = await RedisClient.getValue(key);
  if (existing) {
    throw new ApiError(
      StatusCodes.TOO_MANY_REQUESTS,
      "Vui lòng đợi trước khi yêu cầu mã mới."
    );
  }
};

const storeCode = async (prefix, identifier, code, ttl) => {
  const key = buildRedisKey(prefix, identifier);
  await RedisClient.setValue(key, code, ttl);
};

const readCode = async (prefix, identifier) => {
  const key = buildRedisKey(prefix, identifier);
  return RedisClient.getValue(key);
};

const clearCode = async (prefix, identifier) => {
  const key = buildRedisKey(prefix, identifier);
  await RedisClient.deleteValue(key);
};

const sendVerificationEmail = async (email, code) => {
  const subject = "Xác minh email tài khoản Đặt Đồ Ăn";
  const html = `<p>Xin chào,</p>
  <p>Mã xác minh tài khoản của bạn là <strong>${code}</strong>.</p>
  <p>Mã sẽ hết hạn sau ${getVerificationTTL() / 60} phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
  <p>Trân trọng,<br/>Đội ngũ hỗ trợ</p>`;
  await sendEmail(email, subject, "", html);
};

const sendResetPasswordEmail = async (email, code) => {
  const subject = "Khôi phục mật khẩu tài khoản Đặt Đồ Ăn";
  const html = `<p>Xin chào,</p>
  <p>Mã đặt lại mật khẩu của bạn là <strong>${code}</strong>.</p>
  <p>Mã sẽ hết hạn sau ${getVerificationTTL() / 60} phút. Vui lòng sử dụng mã này để đặt lại mật khẩu trong ứng dụng.</p>
  <p>Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email.</p>
  <p>Trân trọng,<br/>Đội ngũ hỗ trợ</p>`;
  await sendEmail(email, subject, "", html);
};

const buildVendorRestaurantPayload = (vendorRestaurant = {}, user) => {
  const nowSuffix = Date.now().toString(36);
  const baseName = vendorRestaurant.name || `${user.name || "Nha hang"} của bạn`;
  const slugBase = slugify(baseName) || `nha-hang-${nowSuffix}`;
  const slug = `${slugBase}-${nowSuffix}`;

  const categories =
    Array.isArray(vendorRestaurant.categories) && vendorRestaurant.categories.length
      ? vendorRestaurant.categories.map((name, index) => ({
          id: index + 1,
          key: slugify(name),
          name
        }))
      : [];

  return {
    name: baseName,
    slug,
    description: vendorRestaurant.description || "",
    headline: vendorRestaurant.headline || "",
    heroImage: vendorRestaurant.heroImage || "",
    bannerImage: vendorRestaurant.bannerImage || "",
    phone: vendorRestaurant.phone || user.phone || "",
    email: vendorRestaurant.contactEmail || user.email || "",
    website: vendorRestaurant.website || "",
    cuisineTypes: vendorRestaurant.categories || [],
    tags: vendorRestaurant.tags || [],
    address: {
      street: vendorRestaurant.address?.street || "",
      ward: vendorRestaurant.address?.ward || "",
      district: vendorRestaurant.address?.district || "",
      city: vendorRestaurant.address?.city || "",
      locationHint: vendorRestaurant.address?.locationHint || ""
    },
    delivery: {
      baseFee: vendorRestaurant.delivery?.baseFee ?? 0,
      distanceThresholdKm: vendorRestaurant.delivery?.distanceThresholdKm ?? 5,
      feePerExtraKm: vendorRestaurant.delivery?.feePerExtraKm ?? 0,
      estimatedTime:
        vendorRestaurant.delivery?.estimatedTime || {
          min: 20,
          max: 45
        }
    },
    categories,
    status: "active",
    ownerId: user._id
  };
};

const register = async (payload) => {
  if (!payload.email && !payload.phone) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Bạn cần cung cấp email hoặc số điện thoại để đăng ký."
    );
  }

  // Nếu có email, yêu cầu xác minh email trước khi tạo tài khoản
  if (payload.email) {
    const existingEmail = await userModel.findByEmail(payload.email, {
      includeSensitive: true
    });
    if (existingEmail) {
      throw new ApiError(
        StatusCodes.CONFLICT,
        "Email đã được sử dụng, vui lòng chọn email khác."
      );
    }

    // Kiểm tra cooldown
    await ensureCooldown(EMAIL_VERIFICATION_PREFIX, payload.email.trim().toLowerCase());

    // Lưu thông tin đăng ký tạm thời vào Redis (24 giờ)
    const registrationKey = buildRedisKey(REGISTRATION_PENDING_PREFIX, payload.email.trim().toLowerCase());
    const registrationData = {
      name: payload.name || "Người dùng mới",
      email: payload.email,
      phone: payload.phone,
      password: payload.password, // Lưu tạm, sẽ hash khi tạo user
      accountType: payload.accountType || "user",
      managedRestaurantIds: payload.managedRestaurantIds || [],
      vendorRestaurant: payload.vendorRestaurant,
      favoriteCuisines: payload.favoriteCuisines || [],
      dietaryRestrictions: payload.dietaryRestrictions || []
    };
    await RedisClient.setValue(registrationKey, JSON.stringify(registrationData), 24 * 60 * 60);

    // Gửi mã xác minh
    const code = generateNumericCode(6);
    await storeCode(
      EMAIL_VERIFICATION_PREFIX,
      payload.email.trim().toLowerCase(),
      code,
      getVerificationTTL()
    );
    await startCooldown(EMAIL_VERIFICATION_PREFIX, payload.email.trim().toLowerCase());
    await sendVerificationEmail(payload.email, code);

    return {
      message: "Vui lòng kiểm tra email để xác minh tài khoản. Tài khoản sẽ được tạo sau khi xác minh thành công.",
      email: payload.email,
      requiresVerification: true
    };
  }

  // Nếu chỉ có phone (không có email), tạo tài khoản ngay
  if (payload.phone) {
    const existingPhone = await userModel.findByPhone(payload.phone, {
      includeSensitive: true
    });
    if (existingPhone) {
      throw new ApiError(
        StatusCodes.CONFLICT,
        "Số điện thoại đã được sử dụng, vui lòng chọn số khác."
      );
    }
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const accountType = payload.accountType || "user";
  const normalizedManagedRestaurants = Array.isArray(payload.managedRestaurantIds)
    ? [
        ...new Set(
          payload.managedRestaurantIds
            .map((id) => id?.trim())
            .filter((id) => Boolean(id))
        )
      ]
    : [];

  if (normalizedManagedRestaurants.length) {
    const restaurants = await restaurantModel.findByIds(
      normalizedManagedRestaurants
    );
    if (restaurants.length !== normalizedManagedRestaurants.length) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Một hoặc nhiều nhà hàng không tồn tại."
      );
    }
  }

  const user = await userModel.createUser({
    name: payload.name || "Người dùng mới",
    email: payload.email,
    phone: payload.phone,
    passwordHash,
    role: accountType === "vendor" ? "vendor" : "user",
    managedRestaurants: normalizedManagedRestaurants,
    preferences: {
      favoriteCuisines: payload.favoriteCuisines || [],
      dietaryRestrictions: payload.dietaryRestrictions || [],
      notifications: {
        email: true,
        sms: Boolean(payload.phone),
        push: false
      }
    }
  });

  let enrichedUser = user;
  let managedRestaurantIds = [...normalizedManagedRestaurants];

  if (accountType === "vendor") {
    if (!managedRestaurantIds.length && payload.vendorRestaurant) {
      const newRestaurant = await restaurantModel.createRestaurant(
        buildVendorRestaurantPayload(payload.vendorRestaurant, user)
      );
      managedRestaurantIds.push(newRestaurant._id.toString());
    }

    if (!managedRestaurantIds.length) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Vendor cần được gán ít nhất một nhà hàng quản lý."
      );
    }

    const updatedUser = await userModel.updateManagedRestaurants(
      user._id,
      managedRestaurantIds,
      { mode: "replace" }
    );
    if (updatedUser) {
      enrichedUser = updatedUser;
    }
  }

  const tokens = await buildTokens(enrichedUser);
  await userModel.trackLogin(user._id);

  const sanitized = userModel.sanitizeUser(enrichedUser);
  return {
    user: sanitized,
    tokens
  };
};

const login = async ({ identifier, password }) => {
  if (!identifier || !password) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Vui lòng nhập email/số điện thoại và mật khẩu."
    );
  }

  const user = await userModel.findByIdentifier(identifier, {
    includeSensitive: true
  });

  if (!user) {
    throw new ApiError(
      StatusCodes.UNAUTHORIZED,
      "Thông tin đăng nhập không chính xác."
    );
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw new ApiError(
      StatusCodes.UNAUTHORIZED,
      "Thông tin đăng nhập không chính xác."
    );
  }

  if (user.isActive === false) {
    throw new ApiError(
      StatusCodes.FORBIDDEN,
      "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hỗ trợ."
    );
  }

  await userModel.trackLogin(user._id);
  const tokens = await buildTokens(user);

  return {
    user: userModel.sanitizeUser(user),
    tokens
  };
};

const refreshToken = async (refreshTokenValue) => {
  if (!refreshTokenValue) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Thiếu refresh token.");
  }

  let decoded = null;
  try {
    decoded = jwt.verify(refreshTokenValue, getRefreshSecret());
  } catch (error) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Refresh token không hợp lệ.");
  }

  if (decoded.type !== "refresh") {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Refresh token không hợp lệ.");
  }

  const user = await userModel.findById(decoded.sub, {
    includeSensitive: true
  });

  if (!user) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Không tìm thấy người dùng.");
  }

  if (user.tokens?.refresh?.token !== refreshTokenValue) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Refresh token đã bị thu hồi.");
  }

  const tokens = await buildTokens(user);
  return {
    user: userModel.sanitizeUser(user),
    tokens
  };
};

const logout = async (userId) => {
  if (!userId) return;
  await userModel.clearTokens(userId);
};

const requestPasswordReset = async ({ email }) => {
  if (!email) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Vui lòng cung cấp email đã đăng ký."
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await userModel.findByEmail(normalizedEmail, {
    includeSensitive: true
  });

  if (!user) {
    // Trả về thành công để tránh dò tìm email
    return true;
  }

  await ensureCooldown(PASSWORD_RESET_PREFIX, normalizedEmail);
  const code = generateNumericCode(6);
  await storeCode(
    PASSWORD_RESET_PREFIX,
    normalizedEmail,
    code,
    getVerificationTTL()
  );
  await startCooldown(PASSWORD_RESET_PREFIX, normalizedEmail);
  await sendResetPasswordEmail(user.email, code);
  return true;
};

const resetPassword = async ({ email, code, newPassword }) => {
  if (!email || !code || !newPassword) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Thiếu email, mã xác thực hoặc mật khẩu mới."
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const storedCode = await readCode(PASSWORD_RESET_PREFIX, normalizedEmail);
  if (!storedCode || storedCode !== code) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Mã xác thực không chính xác hoặc đã hết hạn.");
  }

  const user = await userModel.findByEmail(normalizedEmail, {
    includeSensitive: true
  });
  if (!user) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy tài khoản.");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await userModel.updatePassword(user._id, passwordHash);
  await clearCode(PASSWORD_RESET_PREFIX, normalizedEmail);
  return true;
};

const requestEmailVerification = async ({ email }) => {
  if (!email) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Email không hợp lệ.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  
  // Kiểm tra xem có thông tin đăng ký tạm thời không (đăng ký mới)
  const registrationKey = buildRedisKey(REGISTRATION_PENDING_PREFIX, normalizedEmail);
  const registrationDataStr = await RedisClient.getValue(registrationKey);
  
  if (registrationDataStr) {
    // Đây là đăng ký mới, gửi mã xác minh
    await ensureCooldown(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
    const code = generateNumericCode(6);
    await storeCode(
      EMAIL_VERIFICATION_PREFIX,
      normalizedEmail,
      code,
      getVerificationTTL()
    );
    await startCooldown(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
    await sendVerificationEmail(normalizedEmail, code);
    return true;
  }

  // Đây là tài khoản đã tồn tại, cần xác minh email
  const user = await userModel.findByEmail(normalizedEmail);

  if (!user) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Email chưa được đăng ký.");
  }

  if (user.emailVerified) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Email đã được xác minh.");
  }

  await ensureCooldown(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
  const code = generateNumericCode(6);
  await storeCode(
    EMAIL_VERIFICATION_PREFIX,
    normalizedEmail,
    code,
    getVerificationTTL()
  );
  await startCooldown(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
  await sendVerificationEmail(user.email, code);
  return true;
};

const verifyEmailCode = async ({ email, code }) => {
  if (!email || !code) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Thiếu email hoặc mã xác minh.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const storedCode = await readCode(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
  if (!storedCode || storedCode !== code) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Mã xác minh không chính xác hoặc đã hết hạn.");
  }

  // Kiểm tra xem có thông tin đăng ký tạm thời không (đăng ký mới)
  const registrationKey = buildRedisKey(REGISTRATION_PENDING_PREFIX, normalizedEmail);
  const registrationDataStr = await RedisClient.getValue(registrationKey);

  if (registrationDataStr) {
    // Đây là đăng ký mới, cần tạo tài khoản
    const registrationData = JSON.parse(registrationDataStr);

    // Kiểm tra lại email chưa được sử dụng
    const existingEmail = await userModel.findByEmail(normalizedEmail, {
      includeSensitive: true
    });
    if (existingEmail) {
      await RedisClient.deleteValue(registrationKey);
      await clearCode(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
      throw new ApiError(
        StatusCodes.CONFLICT,
        "Email đã được sử dụng, vui lòng chọn email khác."
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(registrationData.password, 10);
    const accountType = registrationData.accountType || "user";
    const normalizedManagedRestaurants = Array.isArray(registrationData.managedRestaurantIds)
      ? [
          ...new Set(
            registrationData.managedRestaurantIds
              .map((id) => id?.trim())
              .filter((id) => Boolean(id))
          )
        ]
      : [];

    if (normalizedManagedRestaurants.length) {
      const restaurants = await restaurantModel.findByIds(
        normalizedManagedRestaurants
      );
      if (restaurants.length !== normalizedManagedRestaurants.length) {
        await RedisClient.deleteValue(registrationKey);
        await clearCode(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
        throw new ApiError(
          StatusCodes.BAD_REQUEST,
          "Một hoặc nhiều nhà hàng không tồn tại."
        );
      }
    }

    // Tạo user với emailVerified = true
    const user = await userModel.createUser({
      name: registrationData.name || "Người dùng mới",
      email: registrationData.email,
      phone: registrationData.phone,
      passwordHash,
      role: accountType === "vendor" ? "vendor" : "user",
      managedRestaurants: normalizedManagedRestaurants,
      emailVerified: true, // Đã xác minh email
      preferences: {
        favoriteCuisines: registrationData.favoriteCuisines || [],
        dietaryRestrictions: registrationData.dietaryRestrictions || [],
        notifications: {
          email: true,
          sms: Boolean(registrationData.phone),
          push: false
        }
      }
    });

    let enrichedUser = user;
    let managedRestaurantIds = [...normalizedManagedRestaurants];

    if (accountType === "vendor") {
      if (!managedRestaurantIds.length && registrationData.vendorRestaurant) {
        const newRestaurant = await restaurantModel.createRestaurant(
          buildVendorRestaurantPayload(registrationData.vendorRestaurant, user)
        );
        managedRestaurantIds.push(newRestaurant._id.toString());
      }

      if (!managedRestaurantIds.length) {
        // Xóa user vừa tạo nếu vendor không có restaurant
        await userModel.deleteUser(user._id);
        await RedisClient.deleteValue(registrationKey);
        await clearCode(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
        throw new ApiError(
          StatusCodes.BAD_REQUEST,
          "Vendor cần được gán ít nhất một nhà hàng quản lý."
        );
      }

      const updatedUser = await userModel.updateManagedRestaurants(
        user._id,
        managedRestaurantIds,
        { mode: "replace" }
      );
      if (updatedUser) {
        enrichedUser = updatedUser;
      }
    }

    // Xóa thông tin đăng ký tạm thời
    await RedisClient.deleteValue(registrationKey);
    await clearCode(EMAIL_VERIFICATION_PREFIX, normalizedEmail);

    // Tạo tokens và đăng nhập
    const tokens = await buildTokens(enrichedUser);
    await userModel.trackLogin(user._id);

    const sanitized = userModel.sanitizeUser(enrichedUser);
    return {
      user: sanitized,
      tokens,
      message: "Xác minh email thành công. Tài khoản đã được tạo."
    };
  }

  // Đây là xác minh email cho tài khoản đã tồn tại
  const user = await userModel.findByEmail(normalizedEmail);
  if (!user) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy tài khoản.");
  }

  await userModel.markEmailVerified(user._id);
  await clearCode(EMAIL_VERIFICATION_PREFIX, normalizedEmail);
  return {
    message: "Xác minh email thành công.",
    user: userModel.sanitizeUser(user)
  };
};

export const authService = {
  register,
  login,
  refreshToken,
  logout,
  requestPasswordReset,
  resetPassword,
  requestEmailVerification,
  verifyEmailCode
};

