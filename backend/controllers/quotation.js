const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const AuditLog = require("../models/AuditLog");
const quotationService = require("../services/quotationService");
const {
  createQuotationSchema,
  updateQuotationSchema,
} = require("../validators/quotationValidation");

exports.createQuotation = asyncHandler(async (req, res, next) => {
  const { error, value } = createQuotationSchema.validate(req.body);
  if (error) return next(new ApiError(error.details[0].message, 400));

  const data = {
    ...value,
    createdBy: req.user.id,
    assignedEmployee: req.user.id,
  };

  console.log('🔄 createQuotation - Request body:', req.body);
  console.log('🔄 createQuotation - Final data:', data);

  // Create quotation
  const quotation = await quotationService.createQuotation(data, req.user);

  // Populate relations
  await quotation.populate([
    { path: "createdBy", select: "name position" },
    { path: "assignedEmployee", select: "name position" },
  ]);

  // Prepare response data
  const quotationObj = quotation.toObject();
  const cleanQuotation = {
    ...quotationObj,
    id: quotation._id.toString(),
    createdBy: {
      id: quotationObj.createdBy?._id?.toString(),
      name: quotationObj.createdBy?.name,
      position: quotationObj.createdBy?.position,
    },
    assignedEmployee: {
      id: quotationObj.assignedEmployee?._id?.toString(),
      name: quotationObj.assignedEmployee?.name,
      position: quotationObj.assignedEmployee?.position,
    },
  };

  delete cleanQuotation._id;
  delete cleanQuotation.__v;

  // Send response
  res.status(201).json({
    status: "success",
    message: "تم إنشاء عرض السعر بنجاح",
    data: {
      quotation: cleanQuotation,
    },
  });

  // Create audit log
  try {
    await AuditLog.create({
      actor: req.user.id,
      action: "CREATE_QUOTATION",
      target: quotation._id,
      changes: data,
    });
  } catch (auditError) {
    console.error("AuditLog Error:", auditError);
  }
});

exports.getAllQuotations = asyncHandler(async (req, res) => {
  const {
    search = "",
    status,
    startDate,
    endDate,
    page = 1,
    limit = 10,
  } = req.query;

  const filters = {};

  // Filter by user role
  if (req.user.role !== "مدير") {
    filters.assignedEmployee = req.user._id;
  }

  // Filter by status
  if (status && status !== "all") {
    filters.status = status;
  }

  // Filter by date range
  if (startDate && endDate) {
    filters.date = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  // Search filter
  if (search) {
    filters.$or = [
      { quotationNumber: { $regex: search, $options: "i" } },
      { customerName: { $regex: search, $options: "i" } },
    ];
  }

  const quotations = await quotationService.getAllQuotations(filters, {
    page: parseInt(page),
    limit: parseInt(limit),
  });

  // Transform quotations to include 'id' field and clean up the response
  const transformedQuotations = quotations.quotations.map(quotation => {
    const quotationObj = quotation.toObject ? quotation.toObject() : quotation;
    return {
      ...quotationObj,
      id: quotationObj._id.toString(),
      createdBy: quotationObj.createdBy ? {
        id: quotationObj.createdBy._id?.toString(),
        name: quotationObj.createdBy.name,
        position: quotationObj.createdBy.position,
      } : null,
      assignedEmployee: quotationObj.assignedEmployee ? {
        id: quotationObj.assignedEmployee._id?.toString(),
        name: quotationObj.assignedEmployee.name,
        position: quotationObj.assignedEmployee.position,
      } : null,
    };
  });

  res.status(200).json({
    status: "success",
    data: {
      quotations: transformedQuotations,
      pagination: quotations.pagination,
    },
  });
});

exports.getQuotationById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const quotation = await quotationService.getQuotationById(id, req.user);

  if (!quotation) {
    return next(new ApiError("عرض السعر غير موجود", 404));
  }

  // Populate relations
  await quotation.populate([
    { path: "createdBy", select: "name position" },
    { path: "assignedEmployee", select: "name position" },
  ]);

  // Prepare response data
  const quotationObj = quotation.toObject();
  const cleanQuotation = {
    ...quotationObj,
    id: quotation._id.toString(),
    createdBy: {
      id: quotationObj.createdBy?._id?.toString(),
      name: quotationObj.createdBy?.name,
      position: quotationObj.createdBy?.position,
    },
    assignedEmployee: {
      id: quotationObj.assignedEmployee?._id?.toString(),
      name: quotationObj.assignedEmployee?.name,
      position: quotationObj.assignedEmployee?.position,
    },
  };

  delete cleanQuotation._id;
  delete cleanQuotation.__v;

  res.status(200).json({
    status: "success",
    data: {
      quotation: cleanQuotation,
    },
  });
});

exports.updateQuotation = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { error, value } = updateQuotationSchema.validate(req.body);
  if (error) return next(new ApiError(error.details[0].message, 400));

  console.log('🔄 updateQuotation - Quotation ID:', id);
  console.log('🔄 updateQuotation - Updates:', value);

  const updatedQuotation = await quotationService.updateQuotation(id, value, req.user);

  // Populate relations
  await updatedQuotation.populate([
    { path: "createdBy", select: "name position" },
    { path: "assignedEmployee", select: "name position" },
  ]);

  // Prepare response data
  const quotationObj = updatedQuotation.toObject();
  const cleanQuotation = {
    ...quotationObj,
    id: updatedQuotation._id.toString(),
    createdBy: {
      id: quotationObj.createdBy?._id?.toString(),
      name: quotationObj.createdBy?.name,
      position: quotationObj.createdBy?.position,
    },
    assignedEmployee: {
      id: quotationObj.assignedEmployee?._id?.toString(),
      name: quotationObj.assignedEmployee?.name,
      position: quotationObj.assignedEmployee?.position,
    },
  };

  delete cleanQuotation._id;
  delete cleanQuotation.__v;

  res.status(200).json({
    status: "success",
    message: "تم تحديث عرض السعر بنجاح",
    data: {
      quotation: cleanQuotation,
    },
  });
});

exports.deleteQuotation = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  await quotationService.deleteQuotation(id, req.user);

  res.status(200).json({
    status: "success",
    message: "تم حذف عرض السعر بنجاح",
  });
});

exports.changeQuotationStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status || !["معلق", "مقبول", "مرفوض"].includes(status)) {
    return next(new ApiError("حالة غير صحيحة", 400));
  }

  const updatedQuotation = await quotationService.changeQuotationStatus(id, status, req.user);

  // Populate relations
  await updatedQuotation.populate([
    { path: "createdBy", select: "name position" },
    { path: "assignedEmployee", select: "name position" },
  ]);

  // Prepare response data
  const quotationObj = updatedQuotation.toObject();
  const cleanQuotation = {
    ...quotationObj,
    id: updatedQuotation._id.toString(),
    createdBy: {
      id: quotationObj.createdBy?._id?.toString(),
      name: quotationObj.createdBy?.name,
      position: quotationObj.createdBy?.position,
    },
    assignedEmployee: {
      id: quotationObj.assignedEmployee?._id?.toString(),
      name: quotationObj.assignedEmployee?.name,
      position: quotationObj.assignedEmployee?.position,
    },
  };

  delete cleanQuotation._id;
  delete cleanQuotation.__v;

  res.status(200).json({
    status: "success",
    message: `تم تغيير حالة عرض السعر إلى ${status}`,
    data: {
      quotation: cleanQuotation,
    },
  });
}); 