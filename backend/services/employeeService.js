const Employee = require("../models/Employee");
const Trip = require("../models/Trip");
const ApiError = require("../utils/ApiError");
const { generateToken, getPermissionsForRole } = require("../utils/authUtils");
const { ROLES } = require("../utils/constants");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");
const mongoose = require("mongoose");
const { createAuditLogWithNotify } = require("../utils/notificationService");

exports.createEmployee = async (data, user) => {
  if (user.role !== ROLES.MANAGER)
    throw new ApiError("غير مصرح لك بإنشاء موظف", 403);

  const exists = await Employee.findOne({ username: data.username });
  if (exists) throw new ApiError("اسم المستخدم موجود بالفعل", 409);

  const employee = await Employee.create(data);

  await createAuditLogWithNotify({
    actor: user.id,
    actorName: user.name,
    action: "CREATE_EMPLOYEE",
    target: employee._id,
    changes: data,
    module: "الموظفين",
  });

  return employee;
};

exports.getAllEmployees = async (filters, options) => {
  const page = parseInt(options.page) || 1;
  const limit = parseInt(options.limit) || 10;
  const skip = (page - 1) * limit;

  const query = buildQuery(filters);
  const total = await Employee.countDocuments(query);
  const employees = await Employee.find(query)
    .select("-password")
    .skip(skip)
    .limit(limit)
    .sort("-employmentDate")
    .lean();

  for (let employee of employees) {
    const trips = await Trip.find({ assignedEmployee: employee._id }).lean();
    employee.executedTrips = trips;
    employee.executedTripsCount = trips.length;
  }

  return {
    results: employees.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { employees },
  };
};

exports.getEmployeeById = async (id, user) => {
  const employee = await Employee.findById(id).select("-password");
  if (!employee) throw new ApiError("الموظف غير موجود", 404);

  if (user.role !== ROLES.MANAGER && user.id !== id)
    throw new ApiError("غير مصرح لعرض البيانات", 403);

  return employee;
};

exports.updateEmployee = async (id, data, user) => {
  if (user.role !== ROLES.MANAGER)
    throw new ApiError("غير مصرح بتحديث الموظفين", 403);

  const employee = await Employee.findById(id);
  if (!employee) throw new ApiError("الموظف غير موجود", 404);

  if (data.idDocument && fs.existsSync(data.idDocument)) {
    const result = await cloudinary.uploader.upload(data.idDocument, {
      folder: "employees/id_documents",
    });
    data.idDocument = result.secure_url;
  } else {
    data.idDocument = employee.idDocument;
  }

  if (data.cv && fs.existsSync(data.cv)) {
    const result = await cloudinary.uploader.upload(data.cv, {
      folder: "employees/cvs",
      resource_type: "raw",
    });
    data.cv = result.secure_url;
  } else {
    data.cv = employee.cv;
  }

  const updated = await Employee.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  }).select("-password");

  await createAuditLogWithNotify({
    actor: user.id,
    actorName: user.name,
    action: "UPDATE_EMPLOYEE",
    target: id,
    changes: data,
    module: "الموظفين",
  });

  return updated;
};

exports.deleteEmployee = async (id, user) => {
  if (user.role !== ROLES.MANAGER) throw new ApiError("غير مصرح بالحذف", 403);

  if (user.id === id) throw new ApiError("لا يمكن حذف حسابك", 400);

  const deleted = await Employee.findByIdAndDelete(id);
  if (!deleted) throw new ApiError("الموظف غير موجود", 404);

  await createAuditLogWithNotify({
    actor: user.id,
    actorName: user.name,
    action: "DELETE_EMPLOYEE",
    target: id,
    metadata: { name: deleted.name },
    module: "الموظفين",
  });
};

exports.login = async (username, password, req) => {
  const ip =
    req.ip || req.headers["x-forwarded-for"] || req.connection.remoteAddress;
  const userAgent = req.headers["user-agent"];

  const employee = await Employee.findOne({ username }).select("+password");
  if (!employee || !(await employee.comparePassword(password))) {
    await createAuditLogWithNotify({
      action: "LOGIN_FAILED",
      actor: employee ? employee._id : null,
      actorName: username,
      metadata: { username, ip, userAgent },
      module: "تسجيل الدخول",
    });
    throw new ApiError("بيانات تسجيل الدخول غير صحيحة", 401);
  }

  employee.loginAttempts = 0;
  employee.lastLogin = new Date();
  await employee.save();

  await createAuditLogWithNotify({
    action: "LOGIN_SUCCESS",
    actor: employee._id,
    actorName: employee.name,
    metadata: { username: employee.username, ip, userAgent },
    module: "تسجيل الدخول",
  });

  return {
    token: generateToken(employee._id, employee.role),
    employee: {
      _id: employee._id,
      name: employee.name,
      username: employee.username,
      role: employee.role,
      position: employee.position,
      permissions: getPermissionsForRole(employee.role),
    },
  };
};

exports.updatePassword = async (id, currentPassword, newPassword) => {
  const employee = await Employee.findById(id).select("+password");
  if (!(await employee.comparePassword(currentPassword)))
    throw new ApiError("كلمة المرور الحالية غير صحيحة", 401);

  employee.password = newPassword;
  await employee.save();
  return generateToken(employee._id, employee.role);
};

exports.getConfig = async (user) => {
  if (user.role !== ROLES.MANAGER) throw new ApiError("غير مصرح", 403);

  return {
    roles: Employee.getAvailableRoles(),
    positions: Employee.getAvailablePositions(),
  };
};

function buildQuery(filters) {
  const search = filters.search || {};
  const query = {};

  if (search.id && mongoose.isValidObjectId(search.id)) query._id = search.id;
  if (search.employeeCode)
    query.employeeCode = { $regex: search.employeeCode, $options: "i" };
  if (search.name) query.name = { $regex: search.name, $options: "i" };
  if (search.personalPhone)
    query.personalPhone = { $regex: search.personalPhone, $options: "i" };
  if (search.username)
    query.username = { $regex: search.username, $options: "i" };
  if (search.position) query.position = search.position;
  if (search.status) query.status = search.status;
  if (search.role) query.role = search.role;

  return query;
}
