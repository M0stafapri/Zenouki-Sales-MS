const express = require("express");
const router = express.Router();
const {
  createNewCustomer,
  getCustomers,
  updateCustomer,
  deleteCustomer,
  exportCustomersToExcel,
  //   restoreCustomer,
} = require("../controllers/customer");

const { protect, isRole } = require("../middlewares/authMiddleware");

router.post("/addNewCustomer", protect, createNewCustomer);

router.get("/", protect, getCustomers);
router.patch("/:id", protect, isRole("مدير"), updateCustomer);
router.delete("/:id", protect, isRole("مدير"), deleteCustomer);
router.get("/export", protect, exportCustomersToExcel);

// router.patch("/restore/:id", protect, restoreCustomer);

module.exports = router;
