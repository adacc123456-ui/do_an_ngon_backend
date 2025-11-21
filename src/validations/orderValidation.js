import Joi from "joi";
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from "~/utils/validators";
import { PAYMENT_METHODS, ORDER_STATUSES } from "~/utils/constants";

const optionSchema = Joi.object({
  name: Joi.string().max(120).required(),
  price: Joi.number().min(0).default(0)
});

const orderItemSchema = Joi.object({
  menuItemId: Joi.string().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE)
    .required(),
  quantity: Joi.number().integer().min(1).default(1),
  selectedOptions: Joi.array().items(optionSchema).default([]),
  notes: Joi.string().max(250).allow("", null)
});

const addressSchema = Joi.object({
  label: Joi.string().max(120),
  recipientName: Joi.string().max(120),
  phone: Joi.string().min(8).max(15),
  street: Joi.string().max(200),
  ward: Joi.string().max(120).allow(""),
  district: Joi.string().max(120).allow(""),
  city: Joi.string().max(120),
  note: Joi.string().max(200).allow("")
});

export const orderCreateSchema = Joi.object({
  restaurantId: Joi.string()
    .pattern(OBJECT_ID_RULE)
    .message(OBJECT_ID_RULE_MESSAGE)
    .required(),
  items: Joi.array().items(orderItemSchema).min(1).required(),
  paymentMethod: Joi.string()
    .valid(...Object.values(PAYMENT_METHODS))
    .default(PAYMENT_METHODS.COD),
  promotionCode: Joi.string().max(50).allow("", null),
  addressId: Joi.string()
    .pattern(OBJECT_ID_RULE)
    .message(OBJECT_ID_RULE_MESSAGE)
    .allow(null),
  deliveryAddress: addressSchema.optional(),
  notes: Joi.string().max(250).allow(""),
  estimatedDeliveryTime: Joi.object({
    min: Joi.number().integer().min(0),
    max: Joi.number().integer().min(Joi.ref("min"))
  }).optional()
});

export const orderStatusUpdateSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(ORDER_STATUSES))
    .required(),
  note: Joi.string().max(250).allow("")
});

export const orderDeliveryEstimateSchema = Joi.object({
  estimatedDeliveryTime: Joi.object({
    min: Joi.number().integer().min(0).required(),
    max: Joi.number()
      .integer()
      .min(Joi.ref("min"))
      .required()
  }).required(),
  preparationTimeMinutes: Joi.number().integer().min(0).max(720).allow(null),
  note: Joi.string().max(250).allow("", null)
});

