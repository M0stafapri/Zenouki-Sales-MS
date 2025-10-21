const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const AuditLog = require("../models/AuditLog");
const tripService = require("../services/tripService");
const {
  createTripSchema,
  updateTripSchema,
} = require("../validators/tripValidation");

exports.createTrip = asyncHandler(async (req, res, next) => {
  console.log('🔄 createTrip - Request body:', req.body);
  console.log('🔄 createTrip - commercialPrice:', req.body.commercialPrice);
  console.log('🔄 createTrip - tripPrice:', req.body.tripPrice);
  
  const { error, value } = createTripSchema.validate(req.body);
  if (error) return next(new ApiError(error.details[0].message, 400));

  const paymentProof = req.files?.paymentProof?.[0]?.path || null;
  const data = {
    ...value,
    paymentProof,
    assignedEmployee: req.user.id,
  };
  
  console.log('🔄 createTrip - Final data:', data);

  // إنشاء الرحلة (تأكد أن createTrip تحفظ الرحلة)
  const trip = await tripService.createTrip(data, req.user);

  // Populate العلاقات
  await trip.populate([
    { path: "supplier", select: "name" },
    { path: "assignedEmployee", select: "name position" },
  ]);

  // تجهيز البيانات للرد
  const tripObj = trip.toObject();
  const cleanTrip = {
    ...tripObj,
    id: trip._id.toString(),
    collection: trip.collection,
    supplier: {
      id: tripObj.supplier?._id?.toString(),
      name: tripObj.supplier?.name,
    },
    assignedEmployee: {
      id: tripObj.assignedEmployee?._id?.toString(),
      name: tripObj.assignedEmployee?.name,
      position: tripObj.assignedEmployee?.position,
    },
  };

  delete cleanTrip._id;
  delete cleanTrip.__v;

  // الرد على العميل
  res.status(201).json({
    status: "success",
    message: "تم إنشاء الرحلة بنجاح",
    data: {
      trip: cleanTrip,
    },
  });

  // سجل التدقيق (لا توقف العملية إذا فشل)
  try {
    await AuditLog.create({
      actor: req.user.id,
      action: "CREATE_TRIP", // Use the correct action for trip creation
      target: trip._id,
      changes: data,
    });
  } catch (auditError) {
    console.error("AuditLog Error:", auditError);
  }
});

exports.getAllTrips = asyncHandler(async (req, res) => {
  const {
    search = "",
    supplier,
    employee,
    driver,
    settled,
    dateFilter,
    startDate,
    endDate,
    tripStatus,
    page = 1,
    limit = 10,
  } = req.query;

  const filters = {};

  if (req.user.role !== "مدير") {
    filters.assignedEmployee = req.user._id;
  } else if (employee) {
    filters.assignedEmployee = employee;
  }

  if (supplier) filters.supplier = supplier;
  if (driver) filters.driverName = { $regex: driver, $options: "i" };
  if (settled !== undefined) filters.isSettled = settled === "true";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (dateFilter) {
    switch (dateFilter) {
      case "today":
        filters.tripDate = {
          $gte: today,
          $lt: new Date(today.getTime() + 86400000),
        };
        break;
      case "tomorrow":
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        filters.tripDate = {
          $gte: tomorrow,
          $lt: new Date(tomorrow.getTime() + 86400000),
        };
        break;
      case "yesterday":
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        filters.tripDate = {
          $gte: yesterday,
          $lt: today,
        };
        break;
      case "this_month":
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const nextMonth = new Date(
          today.getFullYear(),
          today.getMonth() + 1,
          1
        );
        filters.tripDate = { $gte: firstDay, $lt: nextMonth };
        break;
    }
  }

  if (startDate || endDate) {
    filters.tripDate = filters.tripDate || {};
    if (startDate) filters.tripDate.$gte = new Date(startDate);
    if (endDate) filters.tripDate.$lte = new Date(endDate);
  }

  if (tripStatus) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (tripStatus) {
      case "مكتملة":
        filters.tripDate = filters.tripDate || {};
        filters.tripDate.$lt = new Date(today.getTime() + 86400000);
        break;

      case "قيد التنفيذ":
        filters.tripDate = filters.tripDate || {};
        filters.tripDate.$gte = today;
        break;

      case "ملغاة":
      case "مرفوضة":
        filters.isSettled = false;
        break;

      case "جميع الحالات":
        break;

      default:
        filters.tripStatus = tripStatus;
        break;
    }
  }

  if (search) {
    filters.$or = [
      { customerName: { $regex: search, $options: "i" } },
      { driverName: { $regex: search, $options: "i" } },
      { carType: { $regex: search, $options: "i" } },
      { path: { $regex: search, $options: "i" } },
      { tripNumber: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;
  const total = await tripService.countTrips(filters);
  const trips = await tripService.getTrips(filters, skip, limit);

  const populatedTrips = await Promise.all(
    trips.map(async (trip) => {
      await trip.populate([
        { path: "supplier", select: "name" },
        { path: "assignedEmployee", select: "name position" },
      ]);
      const t = trip.toObject();
      return {
        ...t,
        id: t._id.toString(),
        supplier: {
          id: t.supplier?._id?.toString(),
          name: t.supplier?.name,
        },
        assignedEmployee: {
          id: t.assignedEmployee?._id?.toString(),
          name: t.assignedEmployee?.name,
          position: t.assignedEmployee?.position,
        },
      };
    })
  );

  res.status(200).json({
    status: "success",
    results: populatedTrips.length,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
    data: { trips: populatedTrips },
  });
});

exports.getTripById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const trip = await tripService.getTripById(id);

  if (!trip || trip.isDeleted) {
    return next(new ApiError("الرحلة غير موجودة", 404));
  }

  const isManager = req.user.role === "مدير";
  const isOwner = trip.assignedEmployee?._id?.toString() === req.user.id;

  if (!isManager && !isOwner) {
    return next(new ApiError("غير مصرح لك بعرض هذه الرحلة", 403));
  }

  const t = trip.toObject();

  const formattedTrip = {
    ...t,
    id: t._id.toString(),
    supplier: t.supplier
      ? {
          id: t.supplier._id?.toString(),
          name: t.supplier.name,
        }
      : null,
    assignedEmployee: t.assignedEmployee
      ? {
          id: t.assignedEmployee._id?.toString(),
          name: t.assignedEmployee.name,
          position: t.assignedEmployee.position,
        }
      : null,
  };

  delete formattedTrip._id;

  res.status(200).json({
    status: "success",
    message: "تم جلب تفاصيل الرحلة بنجاح",
    data: {
      trip: formattedTrip,
    },
  });
});

exports.updateTrip = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const updates = req.body;
  console.log('🔄 PATCH updateTrip - Trip ID:', id);
  console.log('🔄 PATCH updateTrip - Request body:', updates);
  console.log('🔄 PATCH updateTrip - User:', req.user);

  try {
    const { error } = updateTripSchema.validate(updates);
    if (error) {
      console.error('❌ Validation error:', error.details[0].message);
      return next(new ApiError(error.details[0].message, 400));
    }
    console.log('✅ Validation passed');

    if (req.file?.path) {
      updates.paymentProof = req.file.path;
      console.log('📁 File uploaded:', req.file.path);
    }

    const trip = await tripService.getTripById(id);
    if (!trip) {
      console.error('❌ Trip not found:', id);
      return next(new ApiError("الرحلة غير موجودة", 404));
    }
    console.log('✅ Trip found:', trip.tripNumber);

    const isManager = req.user.role === "مدير";
    const isTripOwner =
      trip.assignedEmployee._id.toString() === req.user._id.toString();

    console.log('🔐 Permission check - Is manager:', isManager);
    console.log('🔐 Permission check - Is trip owner:', isTripOwner);
    console.log('🔐 Permission check - Trip assigned employee:', trip.assignedEmployee._id.toString());
    console.log('🔐 Permission check - Current user:', req.user._id.toString());

    if (!isManager && !isTripOwner) {
      console.error('❌ Permission denied');
      return next(new ApiError("غير مصرح لك بتعديل هذه الرحلة", 403));
    }
    console.log('✅ Permission granted');

    console.log('🔄 Calling tripService.updateTrip with updates:', updates);
    const updatedTrip = await tripService.updateTrip(id, updates, req.user);
    console.log('✅ Trip updated in service:', updatedTrip.tripNumber);

    await AuditLog.create({
      actor: req.user.id,
      action: "UPDATE_TRIP",
      target: trip._id,
      changes: updates,
    });
    console.log('✅ Audit log created');

    // Format the response data consistently
    const t = updatedTrip.toObject();
    const formattedTrip = {
      ...t,
      id: t._id.toString(),
      supplier: t.supplier
        ? {
            id: t.supplier._id?.toString(),
            name: t.supplier.name,
          }
        : null,
      assignedEmployee: t.assignedEmployee
        ? {
            id: t.assignedEmployee._id?.toString(),
            name: t.assignedEmployee.name,
            position: t.assignedEmployee.position,
          }
        : null,
    };

    delete formattedTrip._id;
    console.log('✅ Formatted trip response:', formattedTrip);

    res.status(200).json({
      status: "success",
      message: "تم تحديث بيانات الرحلة",
      data: { trip: formattedTrip },
    });
  } catch (err) {
    console.error('❌ Error in updateTrip:', err);
    return next(new ApiError('خطأ في تحديث الرحلة: ' + err.message, 500));
  }
});

exports.deleteTrip = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  try {
    const deletedTrip = await tripService.deleteTrip(id, req.user);

    res.status(200).json({
      status: "success",
      message: "تم حذف الرحلة نهائيًا",
      data: null,
    });
  } catch (error) {
    console.error('Error in deleteTrip:', error);
    return next(new ApiError(error.message || 'خطأ في حذف الرحلة', error.statusCode || 500));
  }
});