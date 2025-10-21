const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: [true, "اسم العميل مطلوب"] },
    customerPhone: { type: String, required: [true, "رقم هاتف العميل مطلوب"] },
    customerWhatsApp: {
      type: String,
      required: [true, "رقم واتساب العميل مطلوب"],
    },
    tripDate: { type: Date, required: [true, "تاريخ الرحلة مطلوب"] },
    tripType: {
      type: String,
      required: [true, "نوع الرحلة مطلوب"],
      enum: [
        "ذهاب",
        "عودة",
        "إيجار يومي",
        "نصف يومي",
        "إيجار مع مبيت",
        "استقبال مطار",
        "تسفير مطار",
        "إيجار بدون سائق",
      ],
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: [true, "اسم الصنف مطلوب"],
    },
    path: { type: String, required: [true, "المسار مطلوب"] },
    carType: {
      type: String,
      required: [true, " مطلوب"],
      // Temporarily disabled validation to fix update issues
      // validate: {
      //   validator: async function (value) {
      //     const carTypes = await mongoose.model("CarType").distinct("name");
      //     return carTypes.includes(value);
      //   },
      //   message: "نوع السيارة غير مسجل في قائمة أنواع السيارات",
      // },
    },
    commercialPrice: { type: Number, required: true, min: 0 },
    tripPrice: { type: Number, min: 0 }, // Add tripPrice field
    paidAmount: { type: Number, required: true, min: 0 },
    collection: { type: Number, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
    commission: { type: Number, default: 0 },
    driverName: { type: String, required: true },
    driverPhone: { type: String, required: true },
    paymentProof: { type: String },
    isSettled: { type: Boolean, default: false },
    tripStatus: {
      type: String,
      enum: ["مكتملة", "قيد التنفيذ", "ملغاة"],
      default: "قيد التنفيذ",
    },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "الموظف المسؤول عن الرحلة مطلوب"],
    },
    tripNumber: {
      type: String,
      unique: true,
      // Not required since pre-save hook will generate it
    },
    // isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

tripSchema.pre("save", async function (next) {
  if (this.tripPrice && this.paidAmount != null) {
    // Calculate collection as the amount still owed by the customer
    // collection = tripPrice - paidAmount (amount owed)
    this.collection = Math.max(0, this.tripPrice - this.paidAmount);
  }

  // Generate unique 8-digit trip number if not set
  if (!this.tripNumber) {
    let unique = false;
    let number;
    while (!unique) {
      number = Math.floor(10000000 + Math.random() * 90000000).toString();
      const exists = await mongoose.models.Trip.findOne({ tripNumber: number });
      if (!exists) unique = true;
    }
    this.tripNumber = number;
  }
  next();
});

module.exports = mongoose.model("Trip", tripSchema);