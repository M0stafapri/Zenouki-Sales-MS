const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "اسم الصنف مطلوب"],
      minlength: 2,
    },
    itemCode: {
      type: String,
      required: [true, "كود الصنف مطلوب"],
      unique: true,
    },
    unitPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    defaultQuantity: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

// Removed tripCount virtual - not needed anymore

module.exports = mongoose.model("Supplier", supplierSchema);
