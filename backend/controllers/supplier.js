const Supplier = require("../models/Supplier");
const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const AuditLog = require("../models/AuditLog");

// ✅ Create Supplier (Manager only)
exports.createSupplier = asyncHandler(async (req, res, next) => {
  if (req.user.role !== "مدير") {
    return next(new ApiError("غير مصرح لك بإضافة الأصناف", 403));
  }

  const { name, itemCode } = req.body;

  if (!name || !itemCode) {
    return next(new ApiError("الرجاء إدخال الاسم وكود الصنف", 400));
  }

  // Check if itemCode already exists
  const existingSupplier = await Supplier.findOne({ itemCode });
  if (existingSupplier) {
    return next(new ApiError("كود الصنف موجود بالفعل", 400));
  }

  const supplier = await Supplier.create({ name, itemCode });
  await AuditLog.create({
    actor: req.user.id,
    action: "CREATE_SUPPLIER",
    target: supplier._id,
    changes: { name, itemCode },
  });

  res.status(201).json({
    status: "success",
    message: "تم إضافة الصنف بنجاح",
    data: { supplier },
  });
});

// ✅ Get All Suppliers (accessible to both roles)
exports.getAllSuppliers = asyncHandler(async (req, res) => {
  const { search = "", page = 1, limit = 10 } = req.query;

  const query = {};

  // 🔍 بحث نصي
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { itemCode: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  // ✅ تحميل الأصناف
  const suppliers = await Supplier.find(query)
    .sort({ createdAt: -1 })
    .skip(Number(skip))
    .limit(Number(limit))
    .lean();

  // إجمالي الأصناف بعد الفلترة
  const total = await Supplier.countDocuments(query);

  res.status(200).json({
    status: "success",
    results: suppliers.length,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
    data: { suppliers },
  });
});

// ✅ Update Supplier (Manager only)
exports.updateSupplier = asyncHandler(async (req, res, next) => {
  if (req.user.role !== "مدير") {
    return next(new ApiError("غير مصرح لك بتعديل الأصناف", 403));
  }

  const { id } = req.params;
  const { name, itemCode } = req.body;
  const updates = {};

  if (name) {
    if (name.trim().length < 2) {
      return next(new ApiError("الاسم يجب أن يحتوي على حرفين على الأقل", 400));
    }
    updates.name = name.trim();
  }

  if (itemCode) {
    // Check if itemCode already exists for another supplier
    const existingSupplier = await Supplier.findOne({ 
      itemCode, 
      _id: { $ne: id } 
    });
    if (existingSupplier) {
      return next(new ApiError("كود الصنف موجود بالفعل", 400));
    }
    updates.itemCode = itemCode;
  }

  const supplier = await Supplier.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!supplier) {
    return next(new ApiError("الصنف غير موجود", 404));
  }

  await AuditLog.create({
    actor: req.user.id,
    action: "UPDATE_SUPPLIER",
    target: supplier._id,
    changes: updates,
  });

  res.status(200).json({
    status: "success",
    message: "تم تحديث بيانات الصنف بنجاح",
    data: { supplier },
  });
});

// ✅ Delete Supplier (Manager only)
exports.deleteSupplier = asyncHandler(async (req, res, next) => {
  if (req.user.role !== "مدير") {
    return next(new ApiError("غير مصرح لك بحذف الأصناف", 403));
  }

  const { id } = req.params;

  const supplier = await Supplier.findByIdAndDelete(id);
  if (!supplier) {
    return next(new ApiError("الصنف غير موجود", 404));
  }

  await AuditLog.create({
    actor: req.user.id,
    action: "DELETE_SUPPLIER",
    target: supplier._id,
    metadata: {
      name: supplier.name,
      itemCode: supplier.itemCode,
    },
  });

  res.status(200).json({
    status: "success",
    message: "تم حذف الصنف",
    data: null,
  });
});