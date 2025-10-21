const Trip = require("../models/Trip");
const ApiError = require("../utils/ApiError");
const { createAuditLogWithNotify } = require("../utils/notificationService");

exports.createTrip = async (data, user) => {
  console.log('🔄 tripService.createTrip - Data:', data);
  console.log('🔄 tripService.createTrip - commercialPrice:', data.commercialPrice);
  console.log('🔄 tripService.createTrip - tripPrice:', data.tripPrice);
  
  const trip = await Trip.create(data);
  
  console.log('🔄 tripService.createTrip - Created trip:', trip);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "CREATE_TRIP",
    target: trip._id,
    changes: data,
    module: "الرحلات",
    actorName: user.name,
  });

  return trip;
};

exports.updateTrip = async (id, updates, user) => {
  console.log('🔄 tripService.updateTrip - Trip ID:', id);
  console.log('🔄 tripService.updateTrip - Updates:', updates);
  console.log('🔄 tripService.updateTrip - User:', user.name);

  const trip = await Trip.findById(id);
  if (!trip) {
    console.error('❌ tripService.updateTrip - Trip not found:', id);
    throw new ApiError("الرحلة غير موجودة", 404);
  }
  console.log('✅ tripService.updateTrip - Trip found:', trip.tripNumber);

  // Allow only managers or trip creator to update
  if (
    user.role !== "مدير" &&
    trip.assignedEmployee.toString() !== user._id.toString()
  ) {
    console.error('❌ tripService.updateTrip - Permission denied');
    throw new ApiError("غير مصرح بتعديل هذه الرحلة", 403);
  }
  console.log('✅ tripService.updateTrip - Permission granted');

  // Calculate collection if tripPrice and paidAmount are being updated
  if (updates.tripPrice !== undefined && updates.paidAmount !== undefined) {
    updates.collection = Math.max(0, updates.tripPrice - updates.paidAmount);
  } else if (updates.tripPrice !== undefined) {
    const paidAmount = updates.paidAmount !== undefined ? updates.paidAmount : trip.paidAmount;
    updates.collection = Math.max(0, updates.tripPrice - paidAmount);
  } else if (updates.paidAmount !== undefined) {
    const tripPrice = updates.tripPrice !== undefined ? updates.tripPrice : trip.tripPrice;
    updates.collection = Math.max(0, tripPrice - updates.paidAmount);
  }

  console.log('🔄 tripService.updateTrip - Calling findByIdAndUpdate with:', updates);
  const updatedTrip = await Trip.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate("supplier", "name").populate("assignedEmployee", "name position");

  console.log('✅ tripService.updateTrip - Trip updated:', updatedTrip.tripNumber);
  console.log('✅ tripService.updateTrip - Updated fields:', Object.keys(updates));

  await createAuditLogWithNotify({
    actor: user._id,
    action: "UPDATE_TRIP",
    target: updatedTrip._id,
    changes: updates,
    module: "الرحلات",
    actorName: user.name,
  });
  console.log('✅ tripService.updateTrip - Audit log created');

  return updatedTrip;
};

exports.deleteTrip = async (id, user) => {
  const trip = await Trip.findById(id);
  if (!trip) throw new ApiError("الرحلة غير موجودة", 404);

  // Allow only managers or trip creator to delete
  if (
    user.role !== "مدير" &&
    trip.assignedEmployee.toString() !== user._id.toString()
  ) {
    throw new ApiError("غير مصرح بحذف هذه الرحلة", 403);
  }

  await Trip.findByIdAndDelete(id);

  await createAuditLogWithNotify({
    actor: user._id,
    action: "DELETE_TRIP",
    target: id,
    changes: trip.toObject(),
    module: "الرحلات",
    actorName: user.name,
  });

  return trip;
};

exports.getTrips = async (filters, skip = 0, limit = 10) => {
  return await Trip.find(filters)
    .populate("supplier", "name")
    .populate("assignedEmployee", "name position")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

exports.countTrips = async (filters) => {
  return await Trip.countDocuments(filters);
};

exports.getTripById = async (id) => {
  const trip = await Trip.findById(id)
    .populate("supplier", "name phone carTypes")
    .populate("assignedEmployee", "name position");

  if (!trip) throw new ApiError("الرحلة غير موجودة", 404);

  return trip;

};
