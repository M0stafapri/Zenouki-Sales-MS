const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "معرف الموظف مطلوب"],
    },
    employeeName: {
      type: String,
      required: [true, "اسم الموظف مطلوب"],
    },
    date: {
      type: Date,
      required: [true, "تاريخ الحضور مطلوب"],
    },
    checkIn: {
      type: String, // Format: "HH:mm:ss"
      required: false,
    },
    checkOut: {
      type: String, // Format: "HH:mm:ss"
      required: false,
    },
    totalHours: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["complete", "partial", "absent", "holiday"],
      default: "absent",
    },
    isStatusManuallySet: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "معرف منشئ السجل مطلوب"],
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

// Compound index to ensure one record per employee per day
attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

// Pre-save middleware to calculate total hours
attendanceSchema.pre("save", function (next) {
  if (this.checkIn && this.checkOut) {
    this.totalHours = this.calculateHours(this.checkIn, this.checkOut);
    
    // Only auto-determine status if it hasn't been manually set
    if (!this.isStatusManuallySet) {
      // Determine status based on hours
      if (this.totalHours >= 7) {
        this.status = "complete";
      } else if (this.totalHours >= 1) {
        this.status = "partial";
      } else {
        this.status = "absent";
      }
    }
  } else if (this.checkIn && !this.checkOut) {
    // Only auto-set to partial if status hasn't been manually set
    if (!this.isStatusManuallySet) {
      this.status = "partial";
    }
  } else {
    // Only auto-set to absent if status hasn't been manually set
    if (!this.isStatusManuallySet) {
      this.status = "absent";
    }
  }
  
  next();
});

// Instance method to calculate hours between two time strings
attendanceSchema.methods.calculateHours = function (checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  
  const [inHours, inMinutes] = checkIn.split(":").map(Number);
  const [outHours, outMinutes] = checkOut.split(":").map(Number);
  
  const startMinutes = inHours * 60 + inMinutes;
  const endMinutes = outHours * 60 + outMinutes;
  
  if (endMinutes < startMinutes) return 0; // Invalid time range
  
  const diffMinutes = endMinutes - startMinutes;
  return Math.round((diffMinutes / 60) * 100) / 100; // Round to 2 decimal places
};

// Static method to get attendance for a specific date range
attendanceSchema.statics.getAttendanceForDateRange = function (employeeId, startDate, endDate) {
  return this.find({
    employeeId,
    date: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ date: 1 });
};

// Static method to get monthly attendance summary
attendanceSchema.statics.getMonthlySummary = function (employeeId, year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  
  return this.aggregate([
    {
      $match: {
        employeeId: new mongoose.Types.ObjectId(employeeId),
        date: {
          $gte: startDate,
          $lte: endDate,
        },
      },
    },
    {
      $group: {
        _id: null,
        totalDays: { $sum: 1 },
        completeDays: {
          $sum: {
            $cond: [{ $eq: ["$status", "complete"] }, 1, 0],
          },
        },
        partialDays: {
          $sum: {
            $cond: [{ $eq: ["$status", "partial"] }, 1, 0],
          },
        },
        absentDays: {
          $sum: {
            $cond: [{ $eq: ["$status", "absent"] }, 1, 0],
          },
        },
        totalHours: { $sum: "$totalHours" },
      },
    },
  ]);
};

module.exports = mongoose.model("Attendance", attendanceSchema); 