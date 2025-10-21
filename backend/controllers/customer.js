const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Employee = require("../models/Employee");
const ApiError = require("../utils/ApiError");
const AuditLog = require("../models/AuditLog");
const validator = require("validator");
const ExcelJS = require("exceljs");

function isValidPhone(phone) {
  if (
    validator.isMobilePhone(phone, ["ar-SA", "ar-EG"], { strictMode: true })
  ) {
    return true;
  }
  return validator.isMobilePhone(phone, "any", { strictMode: true });
}

exports.createNewCustomer = asyncHandler(async (req, res, next) => {
  const assignedEmployee = req.user?.id;
  const { customerName, customerCode, carType = "", notes = "" } = req.body;

  if (!customerName || !customerCode || !assignedEmployee) {
    return next(
      new ApiError("الرجاء إدخال الاسم وكود العميل والموظف المسؤول", 400)
    );
  }

  // If provided, validate phone fields

  // Ensure unique customerCode
  const existingCode = await Customer.findOne({ customerCode });
  if (existingCode) {
    return next(new ApiError("كود العميل مستخدم بالفعل", 409));
  }

  const employeeExists = await Employee.exists({ _id: assignedEmployee });
  if (!employeeExists) {
    return next(new ApiError("الموظف المسؤول غير موجود", 404));
  }

  const customer = await Customer.create({
    customerName,
    customerCode,
    carType,
    assignedEmployee: assignedEmployee,
    notes,
  });

  await AuditLog.create({
    actor: req.user?.id,
    action: "CREATE_CUSTOMER",
    target: customer._id,
    metadata: { assignedEmployee },
  });

  const populatedCustomer = await customer.populate(
    "assignedEmployee",
    "name position username"
  );

  res.status(201).json({
    status: "success",
    message: "تم إنشاء العميل بنجاح",
    data: {
      customer: populatedCustomer,
    },
  });
});

exports.getCustomers = asyncHandler(async (req, res, next) => {
  const { search } = req.query;

  const matchStage = {};

  // 👥 تحديد نطاق الرؤية
  if (req.user.role === "مندوب") {
    matchStage.assignedEmployee = new mongoose.Types.ObjectId(req.user.id);
  } else if (req.user.role === "مدير") {
    // Managers can see all customers (no additional filtering)
  } else {
    return next(new ApiError("غير مصرح لك بعرض قائمة العملاء", 403));
  }

  const pipeline = [
    {
      $match: matchStage,
    },
    {
      $lookup: {
        from: "employees",
        localField: "assignedEmployee",
        foreignField: "_id",
        as: "assignedEmployee",
      },
    },
    {
      $unwind: {
        path: "$assignedEmployee",
        preserveNullAndEmptyArrays: true,
      },
    },
  ];

  // 🔍 دعم البحث
  if (search && search.trim().length > 0) {
    pipeline.push({
      $match: {
        $or: [
          { customerName: { $regex: search, $options: "i" } },
          { customerCode: { $regex: search, $options: "i" } },
          { "assignedEmployee.name": { $regex: search, $options: "i" } },
        ],
      },
    });
  }

  pipeline.push({
    $project: {
      customerName: 1,
      customerCode: 1,
      carType: 1,
      notes: 1,
      assignedEmployee: {
        _id: 1,
        name: 1,
        position: 1,
      },
    },
  });

  const customers = await Customer.aggregate(pipeline);

  res.status(200).json({
    status: "success",
    results: customers.length,
    data: { customers },
  });
});

exports.deleteCustomer = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError("معرّف العميل غير صالح", 400));
  }

  const customer = await Customer.findById(id);
  if (!customer) {
    return next(new ApiError("العميل غير موجود أو تم حذفه مسبقًا", 404));
  }

  // التحقق من الصلاحية: المدير أو الموظف الذي يرى العميل (يعني هو نفسه أضافه)
  if (
    req.user.role !== "مدير" &&
    customer.assignedEmployee.toString() !== req.user.id
  ) {
    return next(new ApiError("غير مصرح لك بحذف هذا العميل", 403));
  }

  await customer.deleteOne();

  await AuditLog.create({
    actor: req.user?.id,
    action: "DELETE_CUSTOMER",
    target: customer._id,
    metadata: {
      customerName: customer.customerName,
      deletedAt: new Date(),
    },
  });

  res.status(200).json({
    status: "success",
    message: `تم حذف العميل (${customer.customerName}) بنجاح`,
    data: {
      customerId: customer._id,
      deletedBy: req.user?.id,
    },
  });
});

exports.updateCustomer = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const updates = req.body;

  const customer = await Customer.findById(id);
  if (!customer || customer.isDeleted) {
    return next(new ApiError("العميل غير موجود", 404));
  }

  // 🛡️ السماح للموظف بتعديل فقط عملائه
  if (req.user.role === "مندوب") {
    if (String(customer.assignedEmployee) !== req.user.id) {
      return next(new ApiError("غير مصرح لك بتعديل هذا العميل", 403));
    }

    // 🧼 إزالة الحقول غير المصرح بها
  const allowedFields = [
      "customerName",
      "customerCode",
      "carType",
      "notes",
    ];
    Object.keys(updates).forEach((field) => {
      if (!allowedFields.includes(field)) delete updates[field];
    });
  }

  // 👮‍♂️ المدير فقط يمكنه تغيير الموظف المسؤول
  if (updates.assignedEmployee && req.user.role !== "مدير") {
    return next(new ApiError("غير مصرح لك بتغيير الموظف المسؤول", 403));
  }

  // 🔁 التحقق من تكرار الهاتف
  // Ensure unique code on update
  if (updates.customerCode && updates.customerCode !== customer.customerCode) {
    const codeExists = await Customer.findOne({
      customerCode: updates.customerCode,
      _id: { $ne: customer._id },
    });
    if (codeExists) {
      return next(new ApiError("كود العميل مستخدم بالفعل", 409));
    }
  }

  if (updates.assignedEmployee) {
    const employeeExists = await Employee.exists({
      _id: updates.assignedEmployee,
    });
    if (!employeeExists) {
      return next(new ApiError("الموظف المسؤول غير موجود", 404));
    }
  }

  Object.assign(customer, updates);
  await customer.save();

  await AuditLog.create({
    actor: req.user?.id,
    action: "UPDATE_CUSTOMER",
    target: customer._id,
    changes: updates,
  });

  const populatedCustomer = await customer.populate(
    "assignedEmployee",
    "name position"
  );

  res.status(200).json({
    status: "success",
    message: "تم تحديث بيانات العميل بنجاح",
    data: { customer: populatedCustomer },
  });
});

exports.exportCustomersToExcel = asyncHandler(async (req, res, next) => {
  if (req.user.role !== "مدير") {
    return next(new ApiError("غير مصرح، يتطلب صلاحيات المدير", 403));
  }

  const customers = await Customer.find({ isDeleted: { $ne: true } }).populate(
    "assignedEmployee",
    "name"
  );

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Customers");

  worksheet.columns = [
    { header: "Customer Code", key: "customerCode", width: 15 },
    { header: "Customer Name", key: "customerName", width: 25 },
    { header: "Assigned Employee", key: "assignedEmployee", width: 25 },
    { header: "Created At", key: "createdAt", width: 20 },
  ];

  customers.forEach((c) => {
    worksheet.addRow({
      customerCode: c.customerCode,
      customerName: c.customerName,
      assignedEmployee: c.assignedEmployee?.name || "غير محدد",
      createdAt: c.createdAt?.toISOString().split("T")[0],
    });
  });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", "attachment; filename=customers.xlsx");
  await workbook.xlsx.write(res);
  res.end();
});

// Optional Feature

// exports.restoreCustomer = asyncHandler(async (req, res, next) => {
//   const { id } = req.params;

//   const customer = await Customer.findById(id);
//   if (!customer || !customer.isDeleted) {
//     return next(new ApiError("العميل غير موجود أو لم يتم حذفه", 404));
//   }

//   customer.isDeleted = false;
//   await customer.save();

//   await AuditLog.create({
//     actor: req.user?.id,
//     action: "RESTORE_CUSTOMER",
//     target: customer._id,
//   });

//   res.status(200).json({
//     status: "success",
//     message: `تم استرجاع العميل (${customer.customerName}) بنجاح`,
//   });
// });