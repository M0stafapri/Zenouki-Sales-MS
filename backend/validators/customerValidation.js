const Joi = require("joi");
const { joiPhoneValidator } = require("../utils/phoneUtils");

exports.createCustomerSchema = Joi.object({
  customerName: Joi.string().min(2).max(50).required(),
  personalPhone: Joi.string().custom(joiPhoneValidator).required(),
  whatsAppNumber: Joi.string().custom(joiPhoneValidator).required(),
  notes: Joi.string().allow(""),
});

exports.updateCustomerSchema = Joi.object({
  customerName: Joi.string().min(2).max(50),
  personalPhone: Joi.string().custom(joiPhoneValidator),
  whatsAppNumber: Joi.string().custom(joiPhoneValidator),
  notes: Joi.string().allow(""),
}).min(1);
