const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendance");
const { protect } = require("../middlewares/authMiddleware");

// Apply authentication middleware to all routes
router.use(protect);

// Attendance routes
// Check in employee
router.post("/check-in/:employeeId", attendanceController.checkIn);

// Check out employee
router.post("/check-out/:employeeId", attendanceController.checkOut);

// Get attendance for a specific date range
router.get("/employee/:employeeId/range", attendanceController.getAttendanceForDateRange);

// Get monthly attendance summary for an employee
router.get("/employee/:employeeId/summary", attendanceController.getMonthlySummary);

// Get all employees attendance for a month (admin only)
router.get("/all-employees/monthly", attendanceController.getAllEmployeesMonthlyAttendance);

// Update attendance record (admin only)
router.put("/:attendanceId", attendanceController.updateAttendance);

// Create attendance record manually (admin only)
router.post("/create", attendanceController.createAttendance);

// Update attendance status (admin only)
router.patch("/:attendanceId/status", attendanceController.updateAttendanceStatus);

// Delete attendance record (admin only)
router.delete("/:attendanceId", attendanceController.deleteAttendance);

// Holiday routes
// Get holidays for a month
router.get("/holidays/month", attendanceController.getHolidaysForMonth);

// Create holiday (admin only)
router.post("/holidays", attendanceController.createHoliday);

// Update holiday (admin only)
router.put("/holidays/:holidayId", attendanceController.updateHoliday);

// Delete holiday (admin only)
router.delete("/holidays/:holidayId", attendanceController.deleteHoliday);

// Check if a specific date is a holiday
router.get("/holidays/check", attendanceController.isHoliday);

module.exports = router; 