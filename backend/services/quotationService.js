const Quotation = require("../models/Quotation");
const ApiError = require("../utils/ApiError");
const { createAuditLogWithNotify } = require("../utils/notificationService");

exports.createQuotation = async (data, user) => {
  console.log('🔄 quotationService.createQuotation - Data:', data);
  
  const quotation = await Quotation.create(data);
  
  console.log('🔄 quotationService.createQuotation - Created quotation:', quotation);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "CREATE_QUOTATION",
    target: quotation._id,
    changes: data,
    module: "عروض الأسعار",
    actorName: user.name,
  });

  return quotation;
};

exports.getAllQuotations = async (filters, options) => {
  const { page = 1, limit = 10 } = options;
  const skip = (page - 1) * limit;

  const quotations = await Quotation.find(filters)
    .populate("createdBy", "name position")
    .populate("assignedEmployee", "name position")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Quotation.countDocuments(filters);

  return {
    quotations,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

exports.getQuotationById = async (id, user) => {
  const quotation = await Quotation.findById(id)
    .populate("createdBy", "name position")
    .populate("assignedEmployee", "name position");

  if (!quotation) {
    return null;
  }

  // Check permissions
  if (
    user.role !== "مدير" &&
    quotation.assignedEmployee.toString() !== user._id.toString()
  ) {
    throw new ApiError("غير مصرح بعرض هذا عرض السعر", 403);
  }

  return quotation;
};

exports.updateQuotation = async (id, updates, user) => {
  console.log('🔄 quotationService.updateQuotation - Quotation ID:', id);
  console.log('🔄 quotationService.updateQuotation - Updates:', updates);

  const quotation = await Quotation.findById(id);
  if (!quotation) {
    console.error('❌ quotationService.updateQuotation - Quotation not found:', id);
    throw new ApiError("عرض السعر غير موجود", 404);
  }
  console.log('✅ quotationService.updateQuotation - Quotation found:', quotation.quotationNumber);

  // Check permissions
  if (
    user.role !== "مدير" &&
    quotation.assignedEmployee.toString() !== user._id.toString()
  ) {
    console.error('❌ quotationService.updateQuotation - Permission denied');
    throw new ApiError("غير مصرح بتعديل هذا عرض السعر", 403);
  }
  console.log('✅ quotationService.updateQuotation - Permission granted');

  console.log('🔄 quotationService.updateQuotation - Calling findByIdAndUpdate with:', updates);
  const updatedQuotation = await Quotation.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate("createdBy", "name position").populate("assignedEmployee", "name position");

  console.log('✅ quotationService.updateQuotation - Quotation updated:', updatedQuotation.quotationNumber);
  console.log('✅ quotationService.updateQuotation - Updated fields:', Object.keys(updates));

  await createAuditLogWithNotify({
    actor: user._id,
    action: "UPDATE_QUOTATION",
    target: updatedQuotation._id,
    changes: updates,
    module: "عروض الأسعار",
    actorName: user.name,
  });
  console.log('✅ quotationService.updateQuotation - Audit log created');

  return updatedQuotation;
};

exports.deleteQuotation = async (id, user) => {
  const quotation = await Quotation.findById(id);
  if (!quotation) throw new ApiError("عرض السعر غير موجود", 404);

  // Check permissions
  if (
    user.role !== "مدير" &&
    quotation.assignedEmployee.toString() !== user._id.toString()
  ) {
    throw new ApiError("غير مصرح بحذف هذا عرض السعر", 403);
  }

  await Quotation.findByIdAndDelete(id);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "DELETE_QUOTATION",
    target: id,
    changes: quotation.toObject(),
    module: "عروض الأسعار",
    actorName: user.name,
  });

  return quotation;
};

exports.changeQuotationStatus = async (id, status, user) => {
  const quotation = await Quotation.findById(id);
  if (!quotation) throw new ApiError("عرض السعر غير موجود", 404);

  // Check permissions
  if (
    user.role !== "مدير" &&
    quotation.assignedEmployee.toString() !== user._id.toString()
  ) {
    throw new ApiError("غير مصرح بتغيير حالة هذا عرض السعر", 403);
  }

  const updatedQuotation = await Quotation.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  ).populate("createdBy", "name position").populate("assignedEmployee", "name position");

  await createAuditLogWithNotify({
    actor: user._id,
    action: "CHANGE_QUOTATION_STATUS",
    target: updatedQuotation._id,
    changes: { status },
    module: "عروض الأسعار",
    actorName: user.name,
  });

  return updatedQuotation;
}; 