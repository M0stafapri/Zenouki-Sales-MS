const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const attendanceService = require("../services/attendanceService");
const holidayService = require("../services/holidayService");

// Check in employee
exports.checkIn = asyncHandler(async (req, res, next) => {
  const { employeeId } = req.params;

  console.log("🔄 attendanceController.checkIn - Employee ID:", employeeId);
  console.log("🔄 attendanceController.checkIn - User:", req.user.name);

  const attendanceRecord = await attendanceService.checkIn(employeeId, req.user);

  // Prepare response data
  const attendanceObj = attendanceRecord.toObject();
  const cleanAttendance = {
    ...attendanceObj,
    id: attendanceRecord._id.toString(),
    employeeId: attendanceObj.employeeId.toString(),
    createdBy: attendanceObj.createdBy.toString(),
    updatedBy: attendanceObj.updatedBy?.toString(),
  };

  delete cleanAttendance._id;
  delete cleanAttendance.__v;

  res.status(200).json({
    status: "success",
    message: "تم تسجيل الحضور بنجاح",
    data: {
      attendance: cleanAttendance,
    },
  });
});

// Check out employee
exports.checkOut = asyncHandler(async (req, res, next) => {
  const { employeeId } = req.params;

  console.log("🔄 attendanceController.checkOut - Employee ID:", employeeId);
  console.log("🔄 attendanceController.checkOut - User:", req.user.name);

  const attendanceRecord = await attendanceService.checkOut(employeeId, req.user);

  // Prepare response data
  const attendanceObj = attendanceRecord.toObject();
  const cleanAttendance = {
    ...attendanceObj,
    id: attendanceRecord._id.toString(),
    employeeId: attendanceObj.employeeId.toString(),
    createdBy: attendanceObj.createdBy.toString(),
    updatedBy: attendanceObj.updatedBy?.toString(),
  };

  delete cleanAttendance._id;
  delete cleanAttendance.__v;

  res.status(200).json({
    status: "success",
    message: "تم تسجيل الانصراف بنجاح",
    data: {
      attendance: cleanAttendance,
    },
  });
});

// Get attendance for a specific date range
exports.getAttendanceForDateRange = asyncHandler(async (req, res, next) => {
  const { employeeId } = req.params;
  const { startDate, endDate } = req.query;

  console.log("🔄 attendanceController.getAttendanceForDateRange - Employee ID:", employeeId);
  console.log("🔄 attendanceController.getAttendanceForDateRange - Date range:", startDate, "to", endDate);

  if (!startDate || !endDate) {
    return next(new ApiError("يجب تحديد تاريخ البداية والنهاية", 400));
  }

  const attendance = await attendanceService.getAttendanceForDateRange(
    employeeId,
    new Date(startDate),
    new Date(endDate),
    req.user
  );

  // Transform attendance records
  const transformedAttendance = attendance.map((record) => {
    const recordObj = record.toObject();
    return {
      ...recordObj,
      id: record._id.toString(),
      employeeId: recordObj.employeeId.toString(),
      createdBy: recordObj.createdBy.toString(),
      updatedBy: recordObj.updatedBy?.toString(),
    };
  });

  res.status(200).json({
    status: "success",
    data: {
      attendance: transformedAttendance,
    },
  });
});

// Get monthly attendance summary
exports.getMonthlySummary = asyncHandler(async (req, res, next) => {
  const { employeeId } = req.params;
  const { year, month } = req.query;

  console.log("🔄 attendanceController.getMonthlySummary - Employee ID:", employeeId);
  console.log("🔄 attendanceController.getMonthlySummary - Year/Month:", year, month);

  if (!year || !month) {
    return next(new ApiError("يجب تحديد السنة والشهر", 400));
  }

  const summary = await attendanceService.getMonthlySummary(
    employeeId,
    parseInt(year),
    parseInt(month),
    req.user
  );

  res.status(200).json({
    status: "success",
    data: {
      summary,
    },
  });
});

// Get all employees attendance for a month (admin only)
exports.getAllEmployeesMonthlyAttendance = asyncHandler(async (req, res, next) => {
  const { year, month } = req.query;

  console.log("🔄 attendanceController.getAllEmployeesMonthlyAttendance - Year/Month:", year, month);

  if (!year || !month) {
    return next(new ApiError("يجب تحديد السنة والشهر", 400));
  }

  const attendance = await attendanceService.getAllEmployeesMonthlyAttendance(
    parseInt(year),
    parseInt(month),
    req.user
  );

  // Transform attendance data
  const transformedAttendance = attendance.map((employeeData) => ({
    employee: {
      id: employeeData.employee.id.toString(),
      name: employeeData.employee.name,
    },
    records: employeeData.records.map((record) => {
      const recordObj = record.toObject();
      return {
        ...recordObj,
        id: record._id.toString(),
        employeeId: recordObj.employeeId._id.toString(),
        createdBy: recordObj.createdBy.toString(),
        updatedBy: recordObj.updatedBy?.toString(),
      };
    }),
  }));

  res.status(200).json({
    status: "success",
    data: {
      attendance: transformedAttendance,
    },
  });
});

// Update attendance record (admin only)
exports.updateAttendance = asyncHandler(async (req, res, next) => {
  const { attendanceId } = req.params;
  const updates = req.body;

  console.log("🔄 attendanceController.updateAttendance - Attendance ID:", attendanceId);
  console.log("🔄 attendanceController.updateAttendance - Updates:", updates);

  const attendanceRecord = await attendanceService.updateAttendance(attendanceId, updates, req.user);

  // Prepare response data
  const attendanceObj = attendanceRecord.toObject();
  const cleanAttendance = {
    ...attendanceObj,
    id: attendanceRecord._id.toString(),
    employeeId: attendanceObj.employeeId.toString(),
    createdBy: attendanceObj.createdBy.toString(),
    updatedBy: attendanceObj.updatedBy?.toString(),
  };

  delete cleanAttendance._id;
  delete cleanAttendance.__v;

  res.status(200).json({
    status: "success",
    message: "تم تحديث سجل الحضور بنجاح",
    data: {
      attendance: cleanAttendance,
    },
  });
});

// Delete attendance record (admin only)
exports.deleteAttendance = asyncHandler(async (req, res, next) => {
  const { attendanceId } = req.params;

  console.log("🔄 attendanceController.deleteAttendance - Attendance ID:", attendanceId);

  await attendanceService.deleteAttendance(attendanceId, req.user);

  res.status(200).json({
    status: "success",
    message: "تم حذف سجل الحضور بنجاح",
  });
});

// Get holidays for a month
exports.getHolidaysForMonth = asyncHandler(async (req, res, next) => {
  const { year, month } = req.query;

  console.log("🔄 attendanceController.getHolidaysForMonth - Year/Month:", year, month);

  if (!year || !month) {
    return next(new ApiError("يجب تحديد السنة والشهر", 400));
  }

  const holidays = await holidayService.getHolidaysForMonth(parseInt(year), parseInt(month), req.user);

  // Transform holidays
  const transformedHolidays = holidays.map((holiday) => {
    const holidayObj = holiday.toObject();
    return {
      ...holidayObj,
      id: holiday._id.toString(),
      createdBy: holidayObj.createdBy.toString(),
      updatedBy: holidayObj.updatedBy?.toString(),
    };
  });

  res.status(200).json({
    status: "success",
    data: {
      holidays: transformedHolidays,
    },
  });
});

// Create holiday (admin only)
exports.createHoliday = asyncHandler(async (req, res, next) => {
  const holidayData = req.body;

  console.log("🔄 attendanceController.createHoliday - Holiday data:", holidayData);

  const holiday = await holidayService.createHoliday(holidayData, req.user);

  // Prepare response data
  const holidayObj = holiday.toObject();
  const cleanHoliday = {
    ...holidayObj,
    id: holiday._id.toString(),
    createdBy: holidayObj.createdBy.toString(),
    updatedBy: holidayObj.updatedBy?.toString(),
  };

  delete cleanHoliday._id;
  delete cleanHoliday.__v;

  res.status(201).json({
    status: "success",
    message: "تم إنشاء الإجازة بنجاح",
    data: {
      holiday: cleanHoliday,
    },
  });
});

// Update holiday (admin only)
exports.updateHoliday = asyncHandler(async (req, res, next) => {
  const { holidayId } = req.params;
  const updates = req.body;

  console.log("🔄 attendanceController.updateHoliday - Holiday ID:", holidayId);
  console.log("🔄 attendanceController.updateHoliday - Updates:", updates);

  const holiday = await holidayService.updateHoliday(holidayId, updates, req.user);

  // Prepare response data
  const holidayObj = holiday.toObject();
  const cleanHoliday = {
    ...holidayObj,
    id: holiday._id.toString(),
    createdBy: holidayObj.createdBy.toString(),
    updatedBy: holidayObj.updatedBy?.toString(),
  };

  delete cleanHoliday._id;
  delete cleanHoliday.__v;

  res.status(200).json({
    status: "success",
    message: "تم تحديث الإجازة بنجاح",
    data: {
      holiday: cleanHoliday,
    },
  });
});

// Delete holiday (admin only)
exports.deleteHoliday = asyncHandler(async (req, res, next) => {
  const { holidayId } = req.params;

  console.log("🔄 attendanceController.deleteHoliday - Holiday ID:", holidayId);

  await holidayService.deleteHoliday(holidayId, req.user);

  res.status(200).json({
    status: "success",
    message: "تم حذف الإجازة بنجاح",
  });
});

// Check if a specific date is a holiday
exports.isHoliday = asyncHandler(async (req, res, next) => {
  const { date } = req.query;

  console.log("🔄 attendanceController.isHoliday - Date:", date);

  if (!date) {
    return next(new ApiError("يجب تحديد التاريخ", 400));
  }

  const holiday = await holidayService.isHoliday(new Date(date));

  res.status(200).json({
    status: "success",
    data: {
      isHoliday: !!holiday,
      holiday: holiday ? {
        id: holiday._id.toString(),
        name: holiday.name,
        date: holiday.date,
        description: holiday.description,
      } : null,
    },
  });
});

// Update attendance status
exports.updateAttendanceStatus = asyncHandler(async (req, res, next) => {
  const { attendanceId } = req.params;
  const { status } = req.body;

  console.log("🔄 attendanceController.updateAttendanceStatus - Attendance ID:", attendanceId);
  console.log("🔄 attendanceController.updateAttendanceStatus - New Status:", status);

  if (!status) {
    return next(new ApiError("حالة الحضور مطلوبة", 400));
  }

  const attendanceRecord = await attendanceService.updateAttendanceStatus(attendanceId, status, req.user);

  // Prepare response data
  const attendanceObj = attendanceRecord.toObject();
  const cleanAttendance = {
    ...attendanceObj,
    id: attendanceRecord._id.toString(),
    employeeId: attendanceObj.employeeId.toString(),
    createdBy: attendanceObj.createdBy.toString(),
    updatedBy: attendanceObj.updatedBy?.toString(),
  };

  delete cleanAttendance._id;
  delete cleanAttendance.__v;

  res.status(200).json({
    status: "success",
    message: "تم تحديث حالة الحضور بنجاح",
    data: {
      attendance: cleanAttendance,
    },
  });
});

// Create attendance record manually (admin only)
exports.createAttendance = asyncHandler(async (req, res, next) => {
  const attendanceData = req.body;

  console.log("🔄 attendanceController.createAttendance - Attendance data:", attendanceData);

  if (!attendanceData.employeeId || !attendanceData.date) {
    return next(new ApiError("معرف الموظف والتاريخ مطلوبان", 400));
  }

  const attendanceRecord = await attendanceService.createAttendance(attendanceData, req.user);

  // Prepare response data
  const attendanceObj = attendanceRecord.toObject();
  const cleanAttendance = {
    ...attendanceObj,
    id: attendanceRecord._id.toString(),
    employeeId: attendanceObj.employeeId.toString(),
    createdBy: attendanceObj.createdBy.toString(),
    updatedBy: attendanceObj.updatedBy?.toString(),
  };

  delete cleanAttendance._id;
  delete cleanAttendance.__v;

  res.status(201).json({
    status: "success",
    message: "تم إنشاء سجل الحضور بنجاح",
    data: {
      attendance: cleanAttendance,
    },
  });
}); 