const express = require("express");
const router = express.Router();
const {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
  getInvoiceStats,
  getInvoicesByTrip,
  addInvoiceItem,
} = require("../controllers/invoice");

const { exportInvoiceToExcel, exportInvoiceToExcelSimple } = require("../utils/invoiceExcelExport");

const { protect } = require("../middlewares/authMiddleware");

router.use(protect);

// Invoice CRUD operations
router.post("/", createInvoice);
router.get("/", getAllInvoices);
router.get("/stats", getInvoiceStats);
router.get("/trip/:tripId", getInvoicesByTrip);
router.get("/:id", getInvoiceById);
router.patch("/:id", updateInvoice);
router.delete("/:id", deleteInvoice);

// Invoice item operations
router.post("/:id/items", addInvoiceItem);


// Export to Excel
router.get("/export/excel/:id", exportInvoiceToExcel);
router.get("/export/excel-simple/:id", exportInvoiceToExcelSimple);

module.exports = router; 