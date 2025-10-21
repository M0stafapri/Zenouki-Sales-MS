const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const invoiceService = require("../services/invoiceService");

exports.createInvoice = asyncHandler(async (req, res, next) => {
  try {
    console.log('🔄 createInvoice controller - Request body:', req.body);
    const invoice = await invoiceService.createInvoice(req.body, req.user);
    console.log('✅ createInvoice controller - Invoice created:', invoice.invoiceNumber);

  // Format response
  const invoiceObj = invoice.toObject();
  const formattedInvoice = {
    ...invoiceObj,
    id: invoice._id.toString(),
    trip: invoiceObj.trip ? {
      id: invoiceObj.trip._id?.toString(),
      tripNumber: invoiceObj.trip.tripNumber,
      customerName: invoiceObj.trip.customerName,
      tripDate: invoiceObj.trip.tripDate,
      path: invoiceObj.trip.path,
    } : null,
    assignedEmployee: {
      id: invoiceObj.assignedEmployee?._id?.toString(),
      name: invoiceObj.assignedEmployee?.name,
      position: invoiceObj.assignedEmployee?.position,
    },
  };

  delete formattedInvoice._id;
  delete formattedInvoice.__v;

  res.status(201).json({
    status: "success",
    message: "تم إنشاء الفاتورة بنجاح",
    data: {
      invoice: formattedInvoice,
    },
  });
  } catch (error) {
    console.error('❌ createInvoice controller - Error:', error);
    next(error);
  }
});

exports.getAllInvoices = asyncHandler(async (req, res) => {
  const {
    search = "",
    status,
    employee,
    month,
    startDate,
    endDate,
    page = 1,
    limit = 10,
  } = req.query;

  const filters = {
    search,
    status,
    employee,
    month,
    startDate,
    endDate,
  };

  // Apply role-based filtering
  if (req.user.role !== "مدير") {
    filters.employee = req.user._id.toString();
  }

  const skip = (page - 1) * limit;
  const { invoices, total } = await invoiceService.getAllInvoices(filters, skip, limit);

  // Format response
  const formattedInvoices = invoices.map((invoice) => {
    const invoiceObj = invoice.toObject();
    return {
      ...invoiceObj,
      id: invoice._id.toString(),
      trip: {
        id: invoiceObj.trip?._id?.toString(),
        tripNumber: invoiceObj.trip?.tripNumber,
        customerName: invoiceObj.trip?.customerName,
        tripDate: invoiceObj.trip?.tripDate,
        path: invoiceObj.trip?.path,
      },
      assignedEmployee: {
        id: invoiceObj.assignedEmployee?._id?.toString(),
        name: invoiceObj.assignedEmployee?.name,
        position: invoiceObj.assignedEmployee?.position,
      },
    };
  });

  res.status(200).json({
    status: "success",
    results: formattedInvoices.length,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
    data: { invoices: formattedInvoices },
  });
});

exports.getInvoiceById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const invoice = await invoiceService.getInvoiceById(id);

  // Check permissions
  const isManager = req.user.role === "مدير";
  const isOwner = invoice.assignedEmployee._id.toString() === req.user.id;

  if (!isManager && !isOwner) {
    return next(new ApiError("غير مصرح لك بعرض هذه الفاتورة", 403));
  }

  // Format response
  const invoiceObj = invoice.toObject();
  const formattedInvoice = {
    ...invoiceObj,
    id: invoice._id.toString(),
    trip: {
      id: invoiceObj.trip?._id?.toString(),
      tripNumber: invoiceObj.trip?.tripNumber,
      customerName: invoiceObj.trip?.customerName,
      tripDate: invoiceObj.trip?.tripDate,
      path: invoiceObj.trip?.path,
      carType: invoiceObj.trip?.carType,
      supplier: invoiceObj.trip?.supplier,
    },
    assignedEmployee: {
      id: invoiceObj.assignedEmployee?._id?.toString(),
      name: invoiceObj.assignedEmployee?.name,
      position: invoiceObj.assignedEmployee?.position,
    },
  };

  delete formattedInvoice._id;
  delete formattedInvoice.__v;

  res.status(200).json({
    status: "success",
    message: "تم جلب تفاصيل الفاتورة بنجاح",
    data: {
      invoice: formattedInvoice,
    },
  });
});

exports.updateInvoice = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const updates = req.body;

  const updatedInvoice = await invoiceService.updateInvoice(id, updates, req.user);

  // Format response
  const invoiceObj = updatedInvoice.toObject();
  const formattedInvoice = {
    ...invoiceObj,
    id: updatedInvoice._id.toString(),
    trip: {
      id: invoiceObj.trip?._id?.toString(),
      tripNumber: invoiceObj.trip?.tripNumber,
      customerName: invoiceObj.trip?.customerName,
      tripDate: invoiceObj.trip?.tripDate,
      path: invoiceObj.trip?.path,
    },
    assignedEmployee: {
      id: invoiceObj.assignedEmployee?._id?.toString(),
      name: invoiceObj.assignedEmployee?.name,
      position: invoiceObj.assignedEmployee?.position,
    },
  };

  delete formattedInvoice._id;
  delete formattedInvoice.__v;

  res.status(200).json({
    status: "success",
    message: "تم تحديث الفاتورة بنجاح",
    data: {
      invoice: formattedInvoice,
    },
  });
});

exports.deleteInvoice = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  await invoiceService.deleteInvoice(id, req.user);

  res.status(200).json({
    status: "success",
    message: "تم حذف الفاتورة بنجاح",
    data: null,
  });
});


exports.getInvoiceStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const filters = {};
  if (startDate && endDate) {
    filters.startDate = startDate;
    filters.endDate = endDate;
  }

  const stats = await invoiceService.getInvoiceStats(filters);

  res.status(200).json({
    status: "success",
    data: {
      stats,
    },
  });
});

exports.getInvoicesByTrip = asyncHandler(async (req, res, next) => {
  const { tripId } = req.params;

  const invoices = await invoiceService.getInvoicesByTrip(tripId);

  // Format response
  const formattedInvoices = invoices.map((invoice) => {
    const invoiceObj = invoice.toObject();
    return {
      ...invoiceObj,
      id: invoice._id.toString(),
      assignedEmployee: {
        id: invoiceObj.assignedEmployee?._id?.toString(),
        name: invoiceObj.assignedEmployee?.name,
        position: invoiceObj.assignedEmployee?.position,
      },
    };
  });

  res.status(200).json({
    status: "success",
    results: formattedInvoices.length,
    data: { invoices: formattedInvoices },
  });
});

exports.addInvoiceItem = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const newItem = req.body;

  const updatedInvoice = await invoiceService.addInvoiceItem(id, newItem, req.user);

  // Format response
  const invoiceObj = updatedInvoice.toObject();
  const formattedInvoice = {
    ...invoiceObj,
    id: updatedInvoice._id.toString(),
    trip: {
      id: invoiceObj.trip?._id?.toString(),
      tripNumber: invoiceObj.trip?.tripNumber,
      customerName: invoiceObj.trip?.customerName,
      tripDate: invoiceObj.trip?.tripDate,
      path: invoiceObj.trip?.path,
    },
    assignedEmployee: {
      id: invoiceObj.assignedEmployee?._id?.toString(),
      name: invoiceObj.assignedEmployee?.name,
      position: invoiceObj.assignedEmployee?.position,
    },
  };

  delete formattedInvoice._id;
  delete formattedInvoice.__v;

  res.status(200).json({
    status: "success",
    message: "تم إضافة البند بنجاح",
    data: {
      invoice: formattedInvoice,
    },
  });
}); 