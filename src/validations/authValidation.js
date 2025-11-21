import Joi from "joi";

const objectIdRule = Joi.string()
  .hex()
  .length(24)
  .message("restaurantIds phải là ObjectId hợp lệ.");

const phoneRule = Joi.string()
  .pattern(/^(0|\+?[1-9][0-9]{6,14})[0-9]*$/)
  .min(8)
  .max(15);

const vendorRestaurantSchema = Joi.object({
  name: Joi.string().min(2).max(150).trim().required(),
  description: Joi.string().max(1000).allow(""),
  headline: Joi.string().max(200).allow(""),
  heroImage: Joi.string().uri().allow(""),
  bannerImage: Joi.string().uri().allow(""),
  phone: phoneRule.optional(),
  contactEmail: Joi.string().email().lowercase().optional(),
  website: Joi.string().uri().allow(""),
  categories: Joi.array().items(Joi.string()).max(10),
  tags: Joi.array().items(Joi.string()).max(20),
  address: Joi.object({
    street: Joi.string().max(200).required(),
    ward: Joi.string().max(120).allow(""),
    district: Joi.string().max(120).allow(""),
    city: Joi.string().max(120).required(),
    locationHint: Joi.string().max(200).allow("")
  }).required(),
  delivery: Joi.object({
    baseFee: Joi.number().min(0),
    distanceThresholdKm: Joi.number().min(0),
    feePerExtraKm: Joi.number().min(0),
    estimatedTime: Joi.object({
      min: Joi.number().min(0),
      max: Joi.number().min(0)
    })
  }).optional()
});

export const registerSchema = Joi.object({
  name: Joi.string().min(2).max(150).trim().required(),
  email: Joi.string().email().lowercase().optional(),
  phone: phoneRule.optional(),
  password: Joi.string().min(6).max(128).required(),
  favoriteCuisines: Joi.array().items(Joi.string()),
  dietaryRestrictions: Joi.array().items(Joi.string()),
  accountType: Joi.string().valid("user", "vendor").default("user"),
  managedRestaurantIds: Joi.array().items(objectIdRule).default([]),
  vendorRestaurant: vendorRestaurantSchema.optional()
})
  .or("email", "phone")
  .custom((value, helpers) => {
    if (value.accountType === "vendor") {
      const hasManagedIds =
        Array.isArray(value.managedRestaurantIds) &&
        value.managedRestaurantIds.length > 0;
      if (!hasManagedIds && !value.vendorRestaurant) {
        return helpers.error("any.custom");
      }
    }
    return value;
  })
  .messages({
    "any.custom":
      "Vendor cần cung cấp managedRestaurantIds hoặc thông tin vendorRestaurant để tạo cửa hàng."
  });

export const loginSchema = Joi.object({
  identifier: Joi.string().required(),
  password: Joi.string().required()
});

export const refreshSchema = Joi.object({
  refreshToken: Joi.string().required()
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().lowercase().required()
});

export const resetPasswordSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  code: Joi.string().length(6).pattern(/^\d+$/).required(),
  newPassword: Joi.string().min(6).max(128).required()
});

export const requestVerificationSchema = Joi.object({
  email: Joi.string().email().lowercase().required()
});

export const verifyEmailSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  code: Joi.string().length(6).pattern(/^\d+$/).required()
});

