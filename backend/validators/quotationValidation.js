const Joi = require("joi");

const quotationItemSchema = Joi.object({
  item: Joi.string()
    .valid(
      "ذهاب",
      "عودة",
      "ايجار يومي",
      "نصف يومي",
      "ايجار مع مبيت",
      "استقبال مطار",
      "تسفير مطار",
      "ايجار بدون سائق"
    )
    .required()
    .messages({
      "any.required": "اسم البند مطلوب",
      "any.only": "نوع البند غير صحيح"
    }),
  description: Joi.string()
    .min(1)
    .required()
    .messages({
      "any.required": "وصف البند مطلوب",
      "string.min": "وصف البند يجب أن يكون على الأقل حرف واحد"
    }),
  unitPrice: Joi.number()
    .min(0)
    .required()
    .messages({
      "any.required": "سعر الوحدة مطلوب",
      "number.min": "سعر الوحدة يجب أن يكون أكبر من أو يساوي صفر"
    }),
  quantity: Joi.number()
    .integer()
    .min(1)
    .required()
    .messages({
      "any.required": "الكمية مطلوبة",
      "number.min": "الكمية يجب أن تكون أكبر من صفر",
      "number.integer": "الكمية يجب أن تكون رقم صحيح"
    }),
  total: Joi.number()
    .min(0)
    .required()
    .messages({
      "any.required": "المجموع مطلوب",
      "number.min": "المجموع يجب أن يكون أكبر من أو يساوي صفر"
    })
});

exports.createQuotationSchema = Joi.object({
  quotationNumber: Joi.string().optional(),
  customerName: Joi.string()
    .min(2)
    .required()
    .messages({
      "any.required": "اسم العميل مطلوب",
      "string.min": "اسم العميل يجب أن يكون على الأقل حرفين"
    }),
  date: Joi.date()
    .required()
    .messages({
      "any.required": "تاريخ عرض السعر مطلوب",
      "date.base": "تاريخ غير صحيح"
    }),
  notes: Joi.string().optional(),
  items: Joi.array()
    .items(quotationItemSchema)
    .min(1)
    .required()
    .messages({
      "any.required": "بنود عرض السعر مطلوبة",
      "array.min": "يجب أن يحتوي عرض السعر على بند واحد على الأقل"
    }),
  subtotal: Joi.number()
    .min(0)
    .required()
    .messages({
      "any.required": "المجموع الفرعي مطلوب",
      "number.min": "المجموع الفرعي يجب أن يكون أكبر من أو يساوي صفر"
    }),
  includeVAT: Joi.boolean().default(false),
  vatAmount: Joi.number()
    .min(0)
    .default(0)
    .messages({
      "number.min": "مبلغ الضريبة يجب أن يكون أكبر من أو يساوي صفر"
    }),
  includeTaxDiscount: Joi.boolean().default(false),
  taxDiscountAmount: Joi.number()
    .min(0)
    .default(0)
    .messages({
      "number.min": "مبلغ الخصم الضريبي يجب أن يكون أكبر من أو يساوي صفر"
    }),
  totalAmount: Joi.number()
    .min(0)
    .required()
    .messages({
      "any.required": "المجموع الكلي مطلوب",
      "number.min": "المجموع الكلي يجب أن يكون أكبر من أو يساوي صفر"
    }),
  status: Joi.string()
    .valid("معلق", "مقبول", "مرفوض")
    .default("معلق")
    .messages({
      "any.only": "حالة غير صحيحة"
    })
});

exports.updateQuotationSchema = Joi.object({
  quotationNumber: Joi.string().optional(),
  customerName: Joi.string()
    .min(2)
    .messages({
      "string.min": "اسم العميل يجب أن يكون على الأقل حرفين"
    }),
  date: Joi.date().messages({
    "date.base": "تاريخ غير صحيح"
  }),
  notes: Joi.string().optional(),
  items: Joi.array()
    .items(quotationItemSchema)
    .min(1)
    .messages({
      "array.min": "يجب أن يحتوي عرض السعر على بند واحد على الأقل"
    }),
  subtotal: Joi.number()
    .min(0)
    .messages({
      "number.min": "المجموع الفرعي يجب أن يكون أكبر من أو يساوي صفر"
    }),
  includeVAT: Joi.boolean(),
  vatAmount: Joi.number()
    .min(0)
    .messages({
      "number.min": "مبلغ الضريبة يجب أن يكون أكبر من أو يساوي صفر"
    }),
  includeTaxDiscount: Joi.boolean(),
  taxDiscountAmount: Joi.number()
    .min(0)
    .messages({
      "number.min": "مبلغ الخصم الضريبي يجب أن يكون أكبر من أو يساوي صفر"
    }),
  totalAmount: Joi.number()
    .min(0)
    .messages({
      "number.min": "المجموع الكلي يجب أن يكون أكبر من أو يساوي صفر"
    }),
  status: Joi.string()
    .valid("معلق", "مقبول", "مرفوض")
    .messages({
      "any.only": "حالة غير صحيحة"
    })
}).min(1); 