const express = require("express");
const { body, param, query } = require("express-validator");
const mongoose = require("mongoose");
const {
  registerNewEmployee,
  login,
  refreshToken,
  getAllEmployees,
  getEmployeesForAttendance,
  getEmployee,
  updateEmployee,
  deleteEmployee,
  getConfig,
  updatePassword,
  getDashboardStats,
} = require("../controllers/employee");

const Employee = require("../models/Employee");
const createUploader = require("../middlewares/uploadMiddleware");
const uploadEmployee = createUploader("employees");
const { protect, isRole } = require("../middlewares/authMiddleware");

const router = express.Router();

//
// 🏥 Health Check (Public - No Auth Required)
//

router.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Server is running",
    timestamp: new Date().toISOString()
  });
});

//
// 📊 Dashboard Statistics (Public - No Auth Required)
//

router.get("/dashboard/stats", getDashboardStats);

//
// 🔐 Validation Groups
//

const employeeValidation = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("الاسم يجب أن يكون بين 2 و50 حرفًا"),
  body("username")
    .trim()
    .isLength({ min: 4, max: 20 })
    .withMessage("اسم المستخدم يجب أن يكون بين 4 و20 حرفًا"),
  body("password")
    .optional()
    .isLength({ min: 8 })
    .withMessage("كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
  body("role")
    .optional()
    .isIn(Employee.getAvailableRoles())
    .withMessage("الدور غير صالح"),
  body("idDocument")
    .optional()
    .matches(/\.(pdf|jpg|jpeg|png)$/)
    .withMessage("مستند الهوية يجب أن يكون PDF أو صورة"),
  body("cv")
    .optional()
    .matches(/\.(pdf|doc|docx)$/)
    .withMessage("السيرة الذاتية يجب أن تكون PDF أو DOC"),
  body("linkedEmployee")
    .optional()
    .isMongoId()
    .withMessage("الموظف المرتبط يجب أن يكون معرف MongoDB صالح"),
];

const queryValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("رقم الصفحة يجب أن يكون عددًا صحيحًا أكبر من 0"),
  query("limit")
    .optional()
    .isInt({ min: 1 })
    .withMessage("الحد يجب أن يكون عددًا صحيحًا أكبر من 0"),
  query("status")
    .optional()
    .isIn(["نشط", "غير نشط", "معلق"])
    .withMessage("حالة الموظف غير صالحة"),
  query("role")
    .optional()
    .isIn(Employee.getAvailableRoles())
    .withMessage("الدور غير صالح"),
  query("position")
    .optional()
    .isIn([
      ...Employee.getAvailablePositions().management,
      ...Employee.getAvailablePositions().operational,
    ])
    .withMessage("الوظيفة غير صالحة"),
];

const updateValidation = [
  body("name").optional().isLength({ min: 2, max: 50 }),
  body("personalPhone").optional().isMobilePhone("ar-EG"),
  body("password").optional().isLength({ min: 8 }),
  body("position")
    .optional()
    .isIn([
      ...Employee.getAvailablePositions().management,
      ...Employee.getAvailablePositions().operational,
    ])
    .withMessage("الوظيفة غير صالحة"),
  body("role").optional().isIn(Employee.getAvailableRoles()),
  body("baseSalary").optional().isInt({ min: 0 }),
  body("commissionRate").optional().isFloat({ min: 0, max: 100 }),
  body("status").optional().isIn(["نشط", "غير نشط", "معلق"]),
  body("linkedEmployee").optional().isMongoId(),
  body("idDocument").optional().isString(),
  body("cv").optional().isString(),
];

//
// 🚪 Auth + Account
//

router.post(
  "/login",
  [
    body("username").notEmpty().withMessage("اسم المستخدم مطلوب"),
    body("password").notEmpty().withMessage("كلمة المرور مطلوبة"),
  ],
  login
);

router.post(
  "/refresh-token",
  [
    body("refreshToken").notEmpty().withMessage("Refresh token is required"),
  ],
  refreshToken
);

router.patch(
  "/password",
  protect,
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("كلمة المرور الحالية مطلوبة"),
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل"),
  ],
  updatePassword
);

//
// 👤 Employee Management (Manager Only)
//

router.post(
  "/register",
  protect,
  isRole("مدير"),
  uploadEmployee.upload,
  employeeValidation,
  registerNewEmployee
);

router.get("/", protect, queryValidation, getAllEmployees);

// Get employees for attendance (available to all authenticated users)
router.get("/attendance", protect, getEmployeesForAttendance);

router.get(
  "/:id",
  protect,
  [
    param("id")
      .isMongoId()
      .withMessage("معرف الموظف يجب أن يكون معرف MongoDB صالح"),
  ],
  getEmployee
);

router.patch(
  "/:id",
  protect,
  [
    param("id").isMongoId().withMessage("معرف الموظف غير صالح"),
    ...updateValidation,
  ],
  updateEmployee
);

router.delete(
  "/:id",
  protect,
  isRole("مدير"),
  [
    param("id")
      .isMongoId()
      .withMessage("معرف الموظف يجب أن يكون معرف MongoDB صالح"),
  ],
  deleteEmployee
);

router.get("/config", protect, isRole("مدير"), getConfig);

module.exports = router;
