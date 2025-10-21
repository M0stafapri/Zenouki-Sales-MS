const express = require("express");
const router = express.Router();
const Trip = require("../models/Trip");
const {
  createTrip,
  getAllTrips,
  getTripById,
  updateTrip,
  deleteTrip,
} = require("../controllers/trip");

const { exportTripsToExcel } = require("../utils/tripExcelExport");
const { exportTripToPDF } = require("../utils/tripPdfExport");

const { protect } = require("../middlewares/authMiddleware");
const createUploader = require("../middlewares/uploadMiddleware");
const removeOldFiles = require("../middlewares/removeOldFiles");
const uploadPaymentProof = createUploader("trips");

router.use(protect);

router.post("/NewTrip", uploadPaymentProof.upload, createTrip);
router.get("/AllTrips", getAllTrips);
router.get("/export/excel", exportTripsToExcel);
router.get("/export/pdf/:id", exportTripToPDF);
router.get("/trip/:id", getTripById);

// PATCH route for status and other simple updates
router.patch('/:id', updateTrip);

// PUT route for full update with file upload
router.put(
  '/:id',
  async (req, res, next) => {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: "الرحلة غير موجودة" });
    req.existingData = { paymentProof: trip.paymentProof };
    next();
  },
  uploadPaymentProof.upload,
  removeOldFiles(["paymentProof"]),
  updateTrip
);

router.delete("/:id", deleteTrip);

module.exports = router;