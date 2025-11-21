import Joi from "joi";

const objectIdRule = Joi.string().hex().length(24);

const optionSchema = Joi.object({
  name: Joi.string().max(120).required(),
  priceDelta: Joi.number().min(0).default(0),
  isDefault: Joi.boolean().default(false)
});

const addonSchema = Joi.object({
  name: Joi.string().max(120).required(),
  price: Joi.number().min(0).required()
});

export const vendorMenuCreateSchema = Joi.object({
  restaurantId: objectIdRule.optional(),
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().allow("").max(3000),
  category: Joi.string().min(2).max(150).required(),
  price: Joi.number().min(0).required(),
  currency: Joi.string().max(10).default("VND"),
  imageUrl: Joi.string().uri().allow(""),
  isAvailable: Joi.boolean().default(true),
  tags: Joi.array().items(Joi.string().max(50)).default([]),
  spiceLevel: Joi.string().valid("mild", "normal", "hot").default("normal"),
  options: Joi.array().items(optionSchema).default([]),
  addons: Joi.array().items(addonSchema).default([])
});

export const vendorMenuUpdateSchema = Joi.object({
  name: Joi.string().min(2).max(200),
  description: Joi.string().allow("").max(3000),
  category: Joi.string().min(2).max(150),
  price: Joi.number().min(0),
  currency: Joi.string().max(10),
  imageUrl: Joi.string().uri().allow(""),
  isAvailable: Joi.boolean(),
  tags: Joi.array().items(Joi.string().max(50)),
  spiceLevel: Joi.string().valid("mild", "normal", "hot"),
  options: Joi.array().items(optionSchema),
  addons: Joi.array().items(addonSchema),
  position: Joi.number().integer().min(0)
}).min(1);

