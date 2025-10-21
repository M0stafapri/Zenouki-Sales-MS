const mongoose = require("mongoose");

const customerSchema = mongoose.Schema({
  // Customer numeric code instead of phone/WhatsApp
  customerCode: {
    type: Number,
    required: [true, "كود العميل مطلوب"],
    unique: true,
  },
  customerName: {
    type: String,
    required: [true, "الاسم مطلوب"],
    trim: true,
    minlength: [2, "الاسم يجب أن يكون أكثر من حرفين"],
    maxlength: [250, "الاسم لا يمكن أن يتجاوز 50 حرفًا"],
  },
  // Phone fields are now optional/deprecated but kept for backward compatibility
  personalPhone: {
    type: String,
    required: false,
  },
  whatsAppNumber: {
    type: String,
  },
  assignedEmployee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: [true, "الموظف المسؤول مطلوب"],
  },
  carType: {
    type: String,
    required: false,
    default: "",
  },
  notes: {
    type: String,
    default: "",
  },
});

module.exports = mongoose.model("Customer", customerSchema);
