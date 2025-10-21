const mongoose = require("mongoose");

const holidaySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "اسم الإجازة مطلوب"],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "تاريخ الإجازة مطلوب"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringMonth: {
      type: Number,
      min: 1,
      max: 12,
      required: function() {
        return this.isRecurring;
      },
    },
    recurringDay: {
      type: Number,
      min: 1,
      max: 31,
      required: function() {
        return this.isRecurring;
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "معرف منشئ الإجازة مطلوب"],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient date queries
holidaySchema.index({ date: 1 });

// Index for recurring holidays
holidaySchema.index({ isRecurring: 1, recurringMonth: 1, recurringDay: 1 });

// Static method to get holidays for a specific date range
holidaySchema.statics.getHolidaysForDateRange = function (startDate, endDate) {
  return this.find({
    date: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ date: 1 });
};

// Static method to get holidays for a specific month
holidaySchema.statics.getHolidaysForMonth = function (year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  
  return this.find({
    date: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ date: 1 });
};

// Static method to check if a specific date is a holiday
holidaySchema.statics.isHoliday = function (date) {
  return this.findOne({
    date: {
      $gte: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
      $lt: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
    },
  });
};

// Pre-save middleware to ensure date is set to start of day
holidaySchema.pre("save", function (next) {
  if (this.date) {
    this.date = new Date(this.date.getFullYear(), this.date.getMonth(), this.date.getDate());
  }
  next();
});

module.exports = mongoose.model("Holiday", holidaySchema); 