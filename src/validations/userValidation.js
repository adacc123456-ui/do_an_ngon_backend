import Joi from "joi";

const phoneRule = Joi.string()
  .pattern(/^(0|\+?[1-9][0-9]{6,14})[0-9]*$/)
  .min(8)
  .max(15);

export const profileUpdateSchema = Joi.object({
  name: Joi.string().min(2).max(150),
  avatarUrl: Joi.string().uri().allow("", null),
  phone: phoneRule.optional(),
  preferences: Joi.object({
    favoriteCuisines: Joi.array().items(Joi.string()).default([]),
    dietaryRestrictions: Joi.array().items(Joi.string()).default([]),
    notifications: Joi.object({
      email: Joi.boolean(),
      sms: Joi.boolean(),
      push: Joi.boolean()
    }).default({})
  }).optional()
});

export const addressCreateSchema = Joi.object({
  label: Joi.string().max(120).required(),
  recipientName: Joi.string().max(120).required(),
  phone: phoneRule.required(),
  street: Joi.string().max(200).required(),
  ward: Joi.string().max(120).allow(""),
  district: Joi.string().max(120).allow(""),
  city: Joi.string().max(120).required(),
  note: Joi.string().max(200).allow(""),
  isDefault: Joi.boolean().optional()
});

export const addressUpdateSchema = Joi.object({
  label: Joi.string().max(120),
  recipientName: Joi.string().max(120),
  phone: phoneRule,
  street: Joi.string().max(200),
  ward: Joi.string().max(120).allow(""),
  district: Joi.string().max(120).allow(""),
  city: Joi.string().max(120),
  note: Joi.string().max(200).allow(""),
  isDefault: Joi.boolean()
});

const objectIdRule = Joi.string()
  .hex()
  .length(24)
  .message("restaurantIds phải là ObjectId hợp lệ.");

export const managedRestaurantsUpdateSchema = Joi.object({
  restaurantIds: Joi.array().items(objectIdRule).default([]),
  mode: Joi.string().valid("replace", "append", "remove").default("replace")
}).custom((value, helpers) => {
  if ((value.mode === "append" || value.mode === "remove") && !value.restaurantIds.length) {
    return helpers.error("any.custom", {
      message: "Vui lòng cung cấp danh sách restaurantIds."
    });
  }
  if (value.mode === "replace" && !Array.isArray(value.restaurantIds)) {
    return helpers.error("any.custom", {
      message: "restaurantIds phải là một mảng."
    });
  }
  return value;
});

