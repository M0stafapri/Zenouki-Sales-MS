const express = require("express");
const router = express.Router();
const {
  createSupplier,
  getAllSuppliers,
  updateSupplier,
  deleteSupplier,
} = require("../controllers/supplier");
const { protect, isRole } = require("../middlewares/authMiddleware");

router.use(protect);

// View suppliers - accessible to both مدير and مندوب
router.get("/", getAllSuppliers);

// Management operations - مدير only
router.post("/NewSupplier", isRole("مدير"), createSupplier);
router.put("/:id", isRole("مدير"), updateSupplier);
router.delete("/:id", isRole("مدير"), deleteSupplier);

module.exports = router;
