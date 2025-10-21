const Joi = require("joi");

exports.createTripSchema = Joi.object({
  customerName: Joi.string().min(2).required(),
  customerPhone: Joi.string().required(),
  customerWhatsApp: Joi.string().required(),
  tripDate: Joi.date().required(),
  tripType: Joi.string()
    .valid(
      "ذهاب",
      "عودة",
      "إيجار يومي",
      "نصف يومي",
      "إيجار مع مبيت",
      "استقبال مطار",
      "تسفير مطار",
      "إيجار بدون سائق"
    )
    .required(),
  supplier: Joi.string().hex().length(24).required(),
  path: Joi.string().required(),
  carType: Joi.string().required(),
  commercialPrice: Joi.number().min(0).required(),
  tripPrice: Joi.number().min(0),
  paidAmount: Joi.number().min(0).required(),
  collection: Joi.number().min(0),
  quantity: Joi.number().min(1).default(1),
  commission: Joi.number().default(0),
  driverName: Joi.string().required(),
  driverPhone: Joi.string().required(),
  isSettled: Joi.boolean().default(false),
  tripNumber: Joi.string().optional(), // Allow tripNumber to be optional so pre-save hook can generate it

  // Optional for backend tools or testing, but ignored in controller
  assignedEmployee: Joi.string().hex().length(24),
});

exports.updateTripSchema = Joi.object({
  // Status and settlement fields
  tripStatus: Joi.string().valid("قيد التنفيذ", "مكتملة", "ملغاة"),
  isSettled: Joi.boolean(),
  
  // Customer information
  customerName: Joi.string().min(2),
  customerPhone: Joi.string(),
  customerWhatsApp: Joi.string(),
  
  // Trip details
  tripDate: Joi.date(),
  tripType: Joi.string().valid(
    "ذهاب",
    "عودة",
    "إيجار يومي",
    "نصف يومي",
    "إيجار مع مبيت",
    "استقبال مطار",
    "تسفير مطار",
    "إيجار بدون سائق"
  ),
  supplier: Joi.string().hex().length(24),
  path: Joi.string(),
  carType: Joi.string(),
  
  // Pricing
  commercialPrice: Joi.number().min(0),
  tripPrice: Joi.number().min(0),
  paidAmount: Joi.number().min(0),
  collection: Joi.number().min(0),
  quantity: Joi.number().min(1),
  commission: Joi.number(),
  
  // Driver information
  driverName: Joi.string(),
  driverPhone: Joi.string(),
  
  // Payment proof
  paymentProof: Joi.string(),
  
  // Trip number (optional)
  tripNumber: Joi.string(),
}).min(1);
