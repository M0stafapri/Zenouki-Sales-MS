const express = require("express");
const router = express.Router();
const quotationController = require("../controllers/quotation");
const { protect } = require("../middlewares/authMiddleware");

// Apply authentication middleware to all routes
router.use(protect);

// Create new quotation
router.post("/", quotationController.createQuotation);

// Get all quotations with filters
router.get("/", quotationController.getAllQuotations);

// Get quotation by ID
router.get("/:id", quotationController.getQuotationById);

// Update quotation
router.put("/:id", quotationController.updateQuotation);

// Delete quotation
router.delete("/:id", quotationController.deleteQuotation);

// Change quotation status
router.patch("/:id/status", quotationController.changeQuotationStatus);

module.exports = router; 