const Holiday = require("../models/Holiday");
const ApiError = require("../utils/ApiError");
const { createAuditLogWithNotify } = require("../utils/notificationService");

// Create new holiday
exports.createHoliday = async (holidayData, user) => {
  console.log("🔄 holidayService.createHoliday - Holiday data:", holidayData);
  console.log("🔄 holidayService.createHoliday - User:", user.name);

  // Check if user has permission to create holidays
  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بإنشاء الإجازات", 403);
  }

  // Check if holiday already exists for the same date
  const existingHoliday = await Holiday.findOne({
    date: {
      $gte: new Date(holidayData.date.getFullYear(), holidayData.date.getMonth(), holidayData.date.getDate()),
      $lt: new Date(holidayData.date.getFullYear(), holidayData.date.getMonth(), holidayData.date.getDate() + 1),
    },
  });

  if (existingHoliday) {
    throw new ApiError("يوجد إجازة بالفعل في هذا التاريخ", 400);
  }

  // Create new holiday
  const holiday = new Holiday({
    ...holidayData,
    createdBy: user._id,
  });

  await holiday.save();

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "CREATE_HOLIDAY",
    target: holiday._id,
    changes: holidayData,
    module: "الإجازات",
    actorName: user.name,
  });

  console.log("✅ holidayService.createHoliday - Holiday created successfully");

  return holiday;
};

// Get all holidays
exports.getAllHolidays = async (user) => {
  console.log("🔄 holidayService.getAllHolidays - User:", user.name);

  const holidays = await Holiday.find().sort({ date: 1 });

  console.log("✅ holidayService.getAllHolidays - Found holidays:", holidays.length);

  return holidays;
};

// Get holidays for a specific month
exports.getHolidaysForMonth = async (year, month, user) => {
  console.log("🔄 holidayService.getHolidaysForMonth - Year/Month:", year, month);

  const holidays = await Holiday.getHolidaysForMonth(year, month);

  console.log("✅ holidayService.getHolidaysForMonth - Found holidays:", holidays.length);

  return holidays;
};

// Get holidays for a specific date range
exports.getHolidaysForDateRange = async (startDate, endDate, user) => {
  console.log("🔄 holidayService.getHolidaysForDateRange - Date range:", startDate, "to", endDate);

  const holidays = await Holiday.getHolidaysForDateRange(startDate, endDate);

  console.log("✅ holidayService.getHolidaysForDateRange - Found holidays:", holidays.length);

  return holidays;
};

// Get holiday by ID
exports.getHolidayById = async (holidayId, user) => {
  console.log("🔄 holidayService.getHolidayById - Holiday ID:", holidayId);

  const holiday = await Holiday.findById(holidayId);
  if (!holiday) {
    throw new ApiError("الإجازة غير موجودة", 404);
  }

  console.log("✅ holidayService.getHolidayById - Holiday found");

  return holiday;
};

// Update holiday
exports.updateHoliday = async (holidayId, updates, user) => {
  console.log("🔄 holidayService.updateHoliday - Holiday ID:", holidayId);
  console.log("🔄 holidayService.updateHoliday - Updates:", updates);

  // Check if user has permission to update holidays
  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بتعديل الإجازات", 403);
  }

  const holiday = await Holiday.findById(holidayId);
  if (!holiday) {
    throw new ApiError("الإجازة غير موجودة", 404);
  }

  // If date is being updated, check for conflicts
  if (updates.date && updates.date.getTime() !== holiday.date.getTime()) {
    const existingHoliday = await Holiday.findOne({
      _id: { $ne: holidayId },
      date: {
        $gte: new Date(updates.date.getFullYear(), updates.date.getMonth(), updates.date.getDate()),
        $lt: new Date(updates.date.getFullYear(), updates.date.getMonth(), updates.date.getDate() + 1),
      },
    });

    if (existingHoliday) {
      throw new ApiError("يوجد إجازة بالفعل في هذا التاريخ", 400);
    }
  }

  // Update the holiday
  Object.assign(holiday, updates, { updatedBy: user._id });
  await holiday.save();

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "UPDATE_HOLIDAY",
    target: holiday._id,
    changes: updates,
    module: "الإجازات",
    actorName: user.name,
  });

  console.log("✅ holidayService.updateHoliday - Holiday updated successfully");

  return holiday;
};

// Delete holiday
exports.deleteHoliday = async (holidayId, user) => {
  console.log("🔄 holidayService.deleteHoliday - Holiday ID:", holidayId);

  // Check if user has permission to delete holidays
  if (user.role !== "مدير") {
    throw new ApiError("غير مصرح بحذف الإجازات", 403);
  }

  const holiday = await Holiday.findById(holidayId);
  if (!holiday) {
    throw new ApiError("الإجازة غير موجودة", 404);
  }

  await Holiday.findByIdAndDelete(holidayId);

  // Create audit log
  await createAuditLogWithNotify({
    actor: user._id,
    action: "DELETE_HOLIDAY",
    target: holidayId,
    changes: holiday.toObject(),
    module: "الإجازات",
    actorName: user.name,
  });

  console.log("✅ holidayService.deleteHoliday - Holiday deleted successfully");

  return holiday;
};

// Check if a specific date is a holiday
exports.isHoliday = async (date) => {
  console.log("🔄 holidayService.isHoliday - Date:", date);

  const holiday = await Holiday.isHoliday(date);

  console.log("✅ holidayService.isHoliday - Result:", !!holiday);

  return holiday;
};

// Get upcoming holidays
exports.getUpcomingHolidays = async (limit = 10) => {
  console.log("🔄 holidayService.getUpcomingHolidays - Limit:", limit);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const holidays = await Holiday.find({
    date: { $gte: today },
  })
    .sort({ date: 1 })
    .limit(limit);

  console.log("✅ holidayService.getUpcomingHolidays - Found holidays:", holidays.length);

  return holidays;
}; 