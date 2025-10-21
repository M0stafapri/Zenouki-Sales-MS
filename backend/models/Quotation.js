const mongoose = require("mongoose");

const quotationItemSchema = new mongoose.Schema({
  item: {
    type: String,
    required: [true, "اسم البند مطلوب"],
    enum: [
      "ذهاب",
      "عودة",
      "ايجار يومي",
      "نصف يومي",
      "ايجار مع مبيت",
      "استقبال مطار",
      "تسفير مطار",
      "ايجار بدون سائق"
    ]
  },
  description: {
    type: String,
    required: [true, "وصف البند مطلوب"]
  },
  unitPrice: {
    type: Number,
    required: [true, "سعر الوحدة مطلوب"],
    min: [0, "سعر الوحدة يجب أن يكون أكبر من أو يساوي صفر"]
  },
  quantity: {
    type: Number,
    required: [true, "الكمية مطلوبة"],
    min: [1, "الكمية يجب أن تكون أكبر من صفر"]
  },
  total: {
    type: Number,
    required: [true, "المجموع مطلوب"],
    min: [0, "المجموع يجب أن يكون أكبر من أو يساوي صفر"]
  }
});

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: [true, "رقم عرض السعر مطلوب"],
      unique: true
    },
    customerName: {
      type: String,
      required: [true, "اسم العميل مطلوب"]
    },
    date: {
      type: Date,
      required: [true, "تاريخ عرض السعر مطلوب"],
      default: Date.now
    },
    notes: {
      type: String,
      default: "يتم توفير سيارات بديلة علي الفور، في حالة تعطل السيارة او توقفها عن الحركة\nقد تتغير الأسعار في حالة تغير أسعار الوقود"
    },
    items: {
      type: [quotationItemSchema],
      required: [true, "بنود عرض السعر مطلوبة"],
      validate: {
        validator: function(items) {
          return items && items.length > 0;
        },
        message: "يجب أن يحتوي عرض السعر على بند واحد على الأقل"
      }
    },
    subtotal: {
      type: Number,
      required: [true, "المجموع الفرعي مطلوب"],
      min: [0, "المجموع الفرعي يجب أن يكون أكبر من أو يساوي صفر"]
    },
    includeVAT: {
      type: Boolean,
      default: false
    },
    vatAmount: {
      type: Number,
      default: 0,
      min: [0, "مبلغ الضريبة يجب أن يكون أكبر من أو يساوي صفر"]
    },
    includeTaxDiscount: {
      type: Boolean,
      default: false
    },
    taxDiscountAmount: {
      type: Number,
      default: 0,
      min: [0, "مبلغ الخصم الضريبي يجب أن يكون أكبر من أو يساوي صفر"]
    },
    totalAmount: {
      type: Number,
      required: [true, "المجموع الكلي مطلوب"],
      min: [0, "المجموع الكلي يجب أن يكون أكبر من أو يساوي صفر"]
    },
    status: {
      type: String,
      enum: ["معلق", "مقبول", "مرفوض"],
      default: "معلق"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "الموظف المنشئ مطلوب"]
    },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "الموظف المسؤول مطلوب"]
    }
  },
  { timestamps: true }
);

// Pre-save hook to generate quotation number if not provided
quotationSchema.pre("save", async function (next) {
  if (!this.quotationNumber) {
    let unique = false;
    let number;
    while (!unique) {
      number = `Q${Math.floor(100000 + Math.random() * 900000)}`;
      const exists = await mongoose.models.Quotation.findOne({ quotationNumber: number });
      if (!exists) unique = true;
    }
    this.quotationNumber = number;
  }
  next();
});

// Pre-save hook to calculate totals
quotationSchema.pre("save", function (next) {
  // Calculate subtotal from items
  this.subtotal = this.items.reduce((sum, item) => sum + item.total, 0);
  
  // Calculate VAT if included
  this.vatAmount = this.includeVAT ? this.subtotal * 0.14 : 0;
  
  // Calculate tax discount if included
  this.taxDiscountAmount = this.includeTaxDiscount ? this.subtotal * 0.03 : 0;
  
  // Calculate total amount
  this.totalAmount = this.subtotal + this.vatAmount - this.taxDiscountAmount;
  
  next();
});

module.exports = mongoose.model("Quotation", quotationSchema); 