const Customer = require("../models/Customer");
const ApiError = require("../utils/ApiError");
const ExcelJS = require("exceljs");
const Employee = require("../models/Employee");
const { createAuditLogWithNotify } = require("../utils/notificationService");

exports.createCustomer = async (data, user) => {
  data.createdBy = user._id;

  const customer = await Customer.create(data);

  await createAuditLogWithNotify({
    actor: user._id,
    actorName: user.name,
    action: "CREATE_CUSTOMER",
    target: customer._id,
    changes: data,
    module: "العملاء",
  });

  return customer;
};

exports.getAllCustomers = async (user, query) => {
  const { search = "", page = 1, limit = 10 } = query;
  const filter = { isDeleted: false };

  if (user.role !== "مدير") {
    filter.createdBy = user._id;
  }

  let matchedEmployeeIds = [];
  if (search) {
    const matchedEmployees = await Employee.find({
      name: { $regex: search, $options: "i" },
    }).select("_id");
    matchedEmployeeIds = matchedEmployees.map((e) => e._id);
  }

  if (search) {
    filter.$or = [
      { customerName: { $regex: search, $options: "i" } },
      { customerCode: { $regex: search, $options: "i" } },
      { assignedEmployee: { $in: matchedEmployeeIds } },
      { notes: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;
  const total = await Customer.countDocuments(filter);

  const customers = await Customer.find(filter)
    .populate("assignedEmployee", "name position")
    .populate("createdBy", "name")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  return { customers, total };
};

exports.updateCustomer = async (id, data, user) => {
  const customer = await Customer.findById(id);
  if (!customer || customer.isDeleted)
    throw new ApiError("العميل غير موجود", 404);

  if (
    user.role !== "مدير" &&
    customer.createdBy.toString() !== user._id.toString()
  ) {
    throw new ApiError("غير مصرح بتعديل هذا العميل", 403);
  }

  const allowedFields =
    user.role === "مدير"
      ? Object.keys(data)
      : [
          "customerName",
          "personalPhone",
          "whatsAppNumber",
          "assignedEmployee",
          "notes",
        ];

  for (const key of allowedFields) {
    if (data[key] !== undefined) customer[key] = data[key];
  }

  await customer.save();

  await createAuditLogWithNotify({
    actor: user._id,
    actorName: user.name,
    action: "UPDATE_CUSTOMER",
    target: customer._id,
    changes: data,
    module: "العملاء",
  });

  return customer;
};

exports.deleteCustomer = async (id, user) => {
  const customer = await Customer.findById(id);
  if (!customer) throw new ApiError("العميل غير موجود", 404);

  if (
    user.role !== "مدير" &&
    customer.createdBy.toString() !== user._id.toString()
  ) {
    throw new ApiError("غير مصرح بحذف هذا العميل", 403);
  }

  await Customer.findByIdAndDelete(id);

  await createAuditLogWithNotify({
    actor: user._id,
    actorName: user.name,
    action: "DELETE_CUSTOMER",
    target: customer._id,
    metadata: { name: customer.customerName },
    module: "العملاء",
  });
};

exports.restoreCustomer = async (id, user) => {
  const customer = await Customer.findById(id);
  if (!customer || !customer.isDeleted)
    throw new ApiError("العميل غير محذوف", 404);

  if (
    user.role !== "مدير" &&
    customer.createdBy.toString() !== user._id.toString()
  )
    throw new ApiError("غير مصرح باسترجاع هذا العميل", 403);

  customer.isDeleted = false;
  await customer.save();

  await createAuditLogWithNotify({
    actor: user._id,
    actorName: user.name,
    action: "RESTORE_CUSTOMER",
    target: customer._id,
    module: "العملاء",
  });

  return customer;
};

exports.exportToExcel = async (user, query) => {
  const { customers } = await exports.getAllCustomers(user, query);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Customers");

  sheet.columns = [
    { header: "كود العميل", key: "customerCode", width: 15 },
    { header: "الاسم", key: "customerName", width: 30 },
    { header: "الملاحظات", key: "notes", width: 40 },
    { header: "الموظف المسؤول", key: "assignedEmployee", width: 30 },
  ];

  customers.forEach((c) =>
    sheet.addRow({
      ...c.toObject(),
      assignedEmployee: c.assignedEmployee?.name || "غير معروف",
    })
  );

  return await workbook.xlsx.writeBuffer();
};
