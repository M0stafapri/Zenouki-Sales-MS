const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    // Removed invoiceNumber field - each item has its own invoice number
    customerName: {
      type: String,
    },
    customerCode: {
      type: Number,
    },
    customerPhone: {
      type: String,
    },
    customerWhatsApp: {
      type: String,
    },
    carType: {
      type: String,
      default: "",
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    items: [
      {
        itemCode: {
          type: String,
        },
        itemName: {
          type: String,
        },
        item: {
          type: String,
        },
        date: {
          type: String,
        },
        description: {
          type: String,
        },
        unitPrice: {
          type: Number,
          min: 0,
        },
        quantity: {
          type: Number,
          min: 1,
          default: 1,
        },
        total: {
          type: Number,
          min: 0,
        },
        // Invoice-level data stored with each item
        invoiceNumber: {
          type: String,
        },
        customerName: {
          type: String,
        },
        customerCode: {
          type: String,
        },
        carType: {
          type: String,
        },
      },
    ],
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: false, // Made optional for direct invoice creation
    },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "الموظف المسؤول مطلوب"],
    },
    notes: {
      type: String,
      default: "",
    },
    paymentDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Pre-save middleware to ensure data integrity
invoiceSchema.pre("save", function (next) {
  // Ensure invoiceDate is set
  if (!this.invoiceDate) {
    this.invoiceDate = new Date();
  }
  
  next();
});

// No pre-save hook needed - each item has its own invoice number

// Virtual for formatted invoice date
invoiceSchema.virtual('formattedDate').get(function() {
  return this.invoiceDate.toLocaleDateString('ar-EG');
});

// Ensure virtuals are included in JSON output
invoiceSchema.set('toJSON', { virtuals: true });
invoiceSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model("Invoice", invoiceSchema); 