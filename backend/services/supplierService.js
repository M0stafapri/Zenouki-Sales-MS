const Supplier = require("../models/Supplier");
const ApiError = require("../utils/ApiError");
const { createAuditLogWithNotify } = require("../utils/notificationService");

exports.createSupplier = async (data, user) => {
  if (user.role !== "مدير")
    throw new ApiError("غير مصرح لك بإضافة الأصناف", 403);

  if (!data.name || !data.itemCode) {
    throw new ApiError("الرجاء إدخال الاسم وكود الصنف", 400);
  }

  // Check if itemCode already exists
  const existingSupplier = await Supplier.findOne({ itemCode: data.itemCode });
  if (existingSupplier) {
    throw new ApiError("كود الصنف موجود بالفعل", 400);
  }

  const supplier = await Supplier.create(data);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "CREATE_SUPPLIER",
    target: supplier._id,
    changes: data,
    module: "الأصناف",
    actorName: user.name,
  });

  return supplier;
};

exports.updateSupplier = async (id, data, user) => {
  if (user.role !== "مدير")
    throw new ApiError("غير مصرح لك بتعديل الأصناف", 403);

  const updates = {};

  if (data.name) {
    if (data.name.trim().length < 2)
      throw new ApiError("الاسم يجب أن يحتوي على حرفين على الأقل", 400);
    updates.name = data.name.trim();
  }

  if (data.itemCode) {
    // Check if itemCode already exists for another supplier
    const existingSupplier = await Supplier.findOne({ 
      itemCode: data.itemCode, 
      _id: { $ne: id } 
    });
    if (existingSupplier) {
      throw new ApiError("كود الصنف موجود بالفعل", 400);
    }
    updates.itemCode = data.itemCode;
  }

  const supplier = await Supplier.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!supplier) throw new ApiError("الصنف غير موجود", 404);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "UPDATE_SUPPLIER",
    target: supplier._id,
    changes: updates,
    module: "الأصناف",
    actorName: user.name,
  });

  return supplier;
};

exports.deleteSupplier = async (id, user) => {
  if (user.role !== "مدير")
    throw new ApiError("غير مصرح لك بحذف الأصناف", 403);

  const supplier = await Supplier.findByIdAndDelete(id);
  if (!supplier) throw new ApiError("الصنف غير موجود", 404);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "DELETE_SUPPLIER",
    target: supplier._id,
    metadata: {
      name: supplier.name,
      itemCode: supplier.itemCode,
    },
    module: "الأصناف",
    actorName: user.name,
  });

  return supplier;
};

exports.getAllSuppliers = async (query = {}) => {
  const { search = "", page = 1, limit = 10 } = query;
  const filters = {};

  if (search) {
    filters.$or = [
      { name: { $regex: search, $options: "i" } },
      { itemCode: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const suppliers = await Supplier.find(filters)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const total = await Supplier.countDocuments(filters);

  return {
    suppliers,
    total,
    page,
    pages: Math.ceil(total / limit),
  };
};
