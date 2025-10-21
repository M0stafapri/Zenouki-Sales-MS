const ExcelJS = require("exceljs");
const Trip = require("../models/Trip");

exports.exportTripsToExcel = async (req, res) => {
  try {
    const filters = {}; // You may reuse your role logic here

    if (req.user.role !== "مدير") {
      filters.assignedEmployee = req.user._id;
    }

    const trips = await Trip.find(filters)
      .populate("supplier", "name")
      .populate("assignedEmployee", "fullName");

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Trips");

    worksheet.columns = [
      { header: "اسم العميل", key: "customerName" },
      { header: "رقم الهاتف", key: "customerPhone" },
      { header: "نوع الرحلة", key: "tripType" },
      { header: "تاريخ الرحلة", key: "tripDate" },
      { header: "الصنف", key: "supplier" },
      { header: "نوع السيارة", key: "carType" },
      { header: "السعر التجاري", key: "commercialPrice" },
      { header: "المبلغ المدفوع", key: "paidAmount" },
      { header: "التحصيل", key: "collection" },
      { header: "الموظف", key: "assignedEmployee" },
      { header: "تم التسوية", key: "isSettled" },
    ];

    trips.forEach((trip) => {
      worksheet.addRow({
        customerName: trip.customerName,
        customerPhone: trip.customerPhone,
        tripType: trip.tripType,
        tripDate: trip.tripDate.toISOString().split("T")[0],
        supplier: trip.supplier?.name,
        carType: trip.carType,
        commercialPrice: trip.commercialPrice,
        paidAmount: trip.paidAmount,
        collection: trip.collection,
        assignedEmployee: trip.assignedEmployee?.name,
        isSettled: trip.isSettled ? "نعم" : "لا",
      });
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", "attachment; filename=trips.xlsx");

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("❌ Excel Export Failed:", err);
    res.status(500).json({ message: "فشل التصدير إلى Excel" });
  }
};
