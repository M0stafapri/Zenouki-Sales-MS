const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Holiday = require("../models/Holiday");
const Employee = require("../models/Employee");
const ApiError = require("../utils/ApiError");
const { createAuditLogWithNotify } = require("../utils/notificationService");

// Helper function to get Cairo time
const getCairoTime = () => {
  return new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" });
};

// Helper function to format time as HH:mm:ss
const formatTime = () => {
  const date = new Date(getCairoTime());
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
};

// Helper function to format date as YYYY-MM-DD
const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Helper function to check if date is Friday
const isFriday = (date) => {
  return date.getDay() === 5; // 5 is Friday
};

// Helper function to check if date is a holiday
const isHoliday = async (date) => {
  const holiday = await Holiday.isHoliday(date);
  return !!holiday;
};

// Helper function to check if date is a non-working day
const isNonWorkingDay = async (date) => {
  return isFriday(date) || await isHoliday(date);
};

// Helper function to check if date is in the future
const isFuture = (date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return date > today;
};

// Helper function to check if date is today
const isToday = (date) => {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
};

// Check in employee
exports.checkIn = async (employeeId, user) => {
  console.log("🔄 attendanceService.checkIn - Employee ID:", employeeId);
  console.log("🔄 attendanceService.checkIn - User:", user.name);

  // Verify employee exists
  const employee = await Employee.findById(employeeId);
  if (!employee) {
    throw new ApiError("الموظف غير موجود", 404);
  }

  // Check permissions
  if (user.role !== "مدير" && user._id.toString() !== employeeId) {
    throw new ApiError("غير مصرح بتسجيل الحضور لهذا الموظف", 403);
  }

  const today = new Date(getCairoTime());
  const dateStr = formatDate(today);

  // Check if it's a non-working day
  if (await isNonWorkingDay(today)) {
    throw new ApiError("لا يمكن تسجيل الحضور في أيام الإجازات أو الجمعة", 400);
  }

  // Check if it's a future date
  if (isFuture(today)) {
    throw new ApiError("لا يمكن تسجيل الحضور لمواعيد مستقبلية", 400);
  }

  // Check if already checked in today
  const existingRecord = await Attendance.findOne({
    employeeId,
    date: {
      $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
      $lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
    },
  });

  if (existingRecord && existingRecord.checkIn) {
    throw new ApiError(
      `تم تسجيل الحضور مسبقاً في الساعة ${existingRecord.checkIn}`,
      400
    );
  }

  const timeStr = formatTime();

  let attendanceRecord;
  if (existingRecord) {
    // Update existing record
    existingRecord.checkIn = timeStr;
    attendanceRecord = await existingRecord.save();
  } else {
    // Create new record
    attendanceRecord = new Attendance({
      employeeId,
      employeeName: employee.name,
      date: today,
      checkIn: timeStr,
      createdBy: user._id,
    });
    await attendanceRecord.save();
  }

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "CHECK_IN",
    target: attendanceRecord._id,
    changes: { checkIn: timeStr },
    module: "الحضور والانصراف",
    actorName: user.name,
  });

  console.log("✅ attendanceService.checkIn - Check-in successful:", timeStr);

  return attendanceRecord;
};

// Check out employee
exports.checkOut = async (employeeId, user) => {
  console.log("🔄 attendanceService.checkOut - Employee ID:", employeeId);
  console.log("🔄 attendanceService.checkOut - User:", user.name);

  // Verify employee exists
  const employee = await Employee.findById(employeeId);
  if (!employee) {
    throw new ApiError("الموظف غير موجود", 404);
  }

  // Check permissions
  if (user.role !== "مدير" && user._id.toString() !== employeeId) {
    throw new ApiError("غير مصرح بتسجيل الانصراف لهذا الموظف", 403);
  }

  const today = new Date(getCairoTime());
  const dateStr = formatDate(today);

  // Check if it's a non-working day
  if (await isNonWorkingDay(today)) {
    throw new ApiError("لا يمكن تسجيل الانصراف في أيام الإجازات أو الجمعة", 400);
  }

  // Check if it's a future date
  if (isFuture(today)) {
    throw new ApiError("لا يمكن تسجيل الانصراف لمواعيد مستقبلية", 400);
  }

  // Find today's attendance record
  const attendanceRecord = await Attendance.findOne({
    employeeId,
    date: {
      $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
      $lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
    },
  });

  if (!attendanceRecord || !attendanceRecord.checkIn) {
    throw new ApiError("يجب تسجيل الحضور أولاً قبل تسجيل الانصراف", 400);
  }

  if (attendanceRecord.checkOut) {
    throw new ApiError(
      `تم تسجيل الانصراف مسبقاً في الساعة ${attendanceRecord.checkOut}`,
      400
    );
  }

  const timeStr = formatTime();

  // Update record with check out time
  attendanceRecord.checkOut = timeStr;
  attendanceRecord.updatedBy = user._id;
  await attendanceRecord.save();

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "CHECK_OUT",
    target: attendanceRecord._id,
    changes: { checkOut: timeStr },
    module: "الحضور والانصراف",
    actorName: user.name,
  });

  console.log("✅ attendanceService.checkOut - Check-out successful:", timeStr);

  return attendanceRecord;
};

// Get attendance for a specific date range
exports.getAttendanceForDateRange = async (employeeId, startDate, endDate, user) => {
  console.log("🔄 attendanceService.getAttendanceForDateRange - Employee ID:", employeeId);
  console.log("🔄 attendanceService.getAttendanceForDateRange - Date range:", startDate, "to", endDate);

  // Check permissions
  if (user.role !== "مدير" && user._id.toString() !== employeeId) {
    throw new ApiError("غير مصرح بعرض سجلات الحضور لهذا الموظف", 403);
  }

  const attendance = await Attendance.getAttendanceForDateRange(employeeId, startDate, endDate);

  console.log("✅ attendanceService.getAttendanceForDateRange - Found records:", attendance.length);

  return attendance;
};

// Get monthly attendance summary
exports.getMonthlySummary = async (employeeId, year, month, user) => {
  console.log("🔄 attendanceService.getMonthlySummary - Employee ID:", employeeId);
  console.log("🔄 attendanceService.getMonthlySummary - Year/Month:", year, month);

  // Check permissions
  if (user.role !== "مدير" && user._id.toString() !== employeeId) {
    throw new ApiError("غير مصرح بعرض إحصائيات الحضور لهذا الموظف", 403);
  }

  const summary = await Attendance.aggregate([
    {
      $match: {
        employeeId: new mongoose.Types.ObjectId(employeeId),
        date: {
          $gte: new Date(year, month - 1, 1),
          $lte: new Date(year, month, 0),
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

  console.log("✅ attendanceService.getMonthlySummary - Summary:", summary);

  return summary[0] || {
    totalDays: 0,
    completeDays: 0,
    partialDays: 0,
    absentDays: 0,
    totalHours: 0,
  };
};

// Get all employees attendance for a month (admin only)
exports.getAllEmployeesMonthlyAttendance = async (year, month, user) => {
  console.log("🔄 attendanceService.getAllEmployeesMonthlyAttendance - Year/Month:", year, month);

  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بعرض إحصائيات الحضور لجميع الموظفين", 403);
  }

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  // Get all active employees (including those without status field)
  const employees = await Employee.find({
    $or: [
      { status: "نشط" },
      { status: { $exists: false } }
    ]
  });
  console.log("👥 Found active employees:", employees.length);
  console.log("👥 Employee details:", employees.map(emp => ({ id: emp._id, name: emp.name, status: emp.status })));

  // Get attendance for all employees in the month
  const attendance = await Attendance.find({
    date: {
      $gte: startDate,
      $lte: endDate,
    },
  }).populate("employeeId", "name");
  console.log("📊 Found attendance records:", attendance.length);

  // Group attendance by employee
  const employeeAttendance = {};
  employees.forEach((employee) => {
    employeeAttendance[employee._id.toString()] = {
      employee: {
        id: employee._id,
        name: employee.name,
      },
      records: [],
    };
  });

  attendance.forEach((record) => {
    const employeeId = record.employeeId._id.toString();
    if (employeeAttendance[employeeId]) {
      employeeAttendance[employeeId].records.push(record);
    }
  });

  console.log("✅ attendanceService.getAllEmployeesMonthlyAttendance - Processed employees:", Object.keys(employeeAttendance).length);

  return Object.values(employeeAttendance);
};

// Update attendance record (admin only)
exports.updateAttendance = async (attendanceId, updates, user) => {
  console.log("🔄 attendanceService.updateAttendance - Attendance ID:", attendanceId);
  console.log("🔄 attendanceService.updateAttendance - Updates:", updates);

  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بتعديل سجلات الحضور", 403);
  }

  const attendance = await Attendance.findById(attendanceId);
  if (!attendance) {
    throw new ApiError("سجل الحضور غير موجود", 404);
  }

  // Update the record
  Object.assign(attendance, updates, { updatedBy: user._id });
  await attendance.save();

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "UPDATE_ATTENDANCE",
    target: attendance._id,
    changes: updates,
    module: "الحضور والانصراف",
    actorName: user.name,
  });

  console.log("✅ attendanceService.updateAttendance - Update successful");

  return attendance;
};

// Delete attendance record (admin only)
exports.deleteAttendance = async (attendanceId, user) => {
  console.log("🔄 attendanceService.deleteAttendance - Attendance ID:", attendanceId);

  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بحذف سجلات الحضور", 403);
  }

  const attendance = await Attendance.findById(attendanceId);
  if (!attendance) {
    throw new ApiError("سجل الحضور غير موجود", 404);
  }

  await Attendance.findByIdAndDelete(attendanceId);

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "DELETE_ATTENDANCE",
    target: attendanceId,
    changes: attendance.toObject(),
    module: "الحضور والانصراف",
    actorName: user.name,
  });

  console.log("✅ attendanceService.deleteAttendance - Delete successful");

  return attendance;
};

// Update attendance status manually
exports.updateAttendanceStatus = async (attendanceId, newStatus, user) => {
  console.log("🔄 attendanceService.updateAttendanceStatus - Attendance ID:", attendanceId);
  console.log("🔄 attendanceService.updateAttendanceStatus - New Status:", newStatus);
  console.log("🔄 attendanceService.updateAttendanceStatus - User:", user.name);

  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بتعديل حالة الحضور", 403);
  }

  // Validate status
  const validStatuses = ["complete", "partial", "absent"];
  if (!validStatuses.includes(newStatus)) {
    throw new ApiError("حالة الحضور غير صالحة", 400);
  }

  const attendance = await Attendance.findById(attendanceId);
  if (!attendance) {
    throw new ApiError("سجل الحضور غير موجود", 404);
  }

  const oldStatus = attendance.status;
  
  // Update the status and mark as manually set
  attendance.status = newStatus;
  attendance.isStatusManuallySet = true;
  attendance.updatedBy = user._id;
  await attendance.save();

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "UPDATE_ATTENDANCE_STATUS",
    target: attendance._id,
    changes: { 
      status: { from: oldStatus, to: newStatus }
    },
    module: "الحضور والانصراف",
    actorName: user.name,
  });

  console.log("✅ attendanceService.updateAttendanceStatus - Status updated from", oldStatus, "to", newStatus);

  return attendance;
};

// Create attendance record manually (admin only)
exports.createAttendance = async (attendanceData, user) => {
  console.log("🔄 attendanceService.createAttendance - Attendance data:", attendanceData);
  console.log("🔄 attendanceService.createAttendance - User:", user.name);

  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بإنشاء سجلات الحضور", 403);
  }

  // Verify employee exists
  const employee = await Employee.findById(attendanceData.employeeId);
  if (!employee) {
    throw new ApiError("الموظف غير موجود", 404);
  }

  // Check if attendance record already exists for this date
  const existingRecord = await Attendance.findOne({
    employeeId: attendanceData.employeeId,
    date: {
      $gte: new Date(attendanceData.date),
      $lt: new Date(new Date(attendanceData.date).getTime() + 24 * 60 * 60 * 1000),
    },
  });

  if (existingRecord) {
    throw new ApiError("يوجد سجل حضور موجود لهذا التاريخ", 400);
  }

  // Create new attendance record
  const attendanceRecord = new Attendance({
    employeeId: attendanceData.employeeId,
    employeeName: employee.name,
    date: new Date(attendanceData.date),
    checkIn: attendanceData.checkIn || null,
    checkOut: attendanceData.checkOut || null,
    status: attendanceData.status || "absent",
    isStatusManuallySet: true, // Mark as manually set since we're creating with a specific status
    totalHours: attendanceData.totalHours || 0,
    notes: attendanceData.notes || "",
    createdBy: user._id,
  });

  await attendanceRecord.save();

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "CREATE_ATTENDANCE",
    target: attendanceRecord._id,
    changes: attendanceData,
    module: "الحضور والانصراف",
    actorName: user.name,
  });

  console.log("✅ attendanceService.createAttendance - Attendance record created successfully");

  return attendanceRecord;
}; 