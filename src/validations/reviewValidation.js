import Joi from "joi";
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from "~/utils/validators";

export const createReviewSchema = Joi.object({
  restaurantId: Joi.string()
    .pattern(OBJECT_ID_RULE)
    .message(OBJECT_ID_RULE_MESSAGE)
    .required(),
  menuItemId: Joi.string()
    .pattern(OBJECT_ID_RULE)
    .message(OBJECT_ID_RULE_MESSAGE)
    .allow(null, ""),
  orderId: Joi.string()
    .pattern(OBJECT_ID_RULE)
    .message(OBJECT_ID_RULE_MESSAGE)
    .required(),
  rating: Joi.number().min(1).max(5).required(),
  comment: Joi.string().max(1000).allow(""),
  photos: Joi.array().items(Joi.string().uri()),
  tags: Joi.array().items(Joi.string())
});

