const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const Trip = require("../models/Trip");

const { reshape } = require("arabic-reshaper");
const { fromString } = require("bidi-js");

const formatArabic = (text) => {
  if (!text) return "—";
  try {
    return fromString(reshape(String(text))).toString();
  } catch (e) {
    return String(text);
  }
};

const formatArabicDate = (date) => {
  if (!date) return "—";
  const options = {
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  return new Date(date).toLocaleDateString("ar-EG", options);
};

exports.exportTripToPDF = async (req, res) => {
  const { id } = req.params;
  if (!id)
    return res.status(400).json({ error: formatArabic("معرف الرحلة مطلوب") });

  let doc;
  try {
    const trip = await Trip.findById(id)
      .populate("supplier", "name")
      .populate("assignedEmployee", "name position")
      .lean();

    if (!trip)
      return res.status(404).json({ error: formatArabic("الرحلة غير موجودة") });

    doc = new PDFDocument({ margin: 50, size: "A4", lang: "ar" });

    doc.on("error", (err) => {
      console.error("PDF Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: formatArabic("خطأ في إنشاء الملف") });
      }
      doc.end();
    });

    res.setHeader("Content-Type", "application/pdf; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(`رحلة_${id}.pdf`)}`
    );

    doc.pipe(res);

    // Fonts
    const fontsDir = path.join(__dirname, "../fonts");
    const arabicFont = path.join(fontsDir, "Amiri-Regular.ttf");
    const arabicFontBold = path.join(fontsDir, "Amiri-Bold.ttf");

    if (!fs.existsSync(arabicFont)) {
      throw new Error(formatArabic("خط Amiri غير موجود"));
    }

    doc.registerFont("Arabic", arabicFont);
    doc.registerFont("ArabicBold", arabicFontBold);

    doc
      .font("ArabicBold")
      .fontSize(20)
      .fillColor("#2c3e50")
      .text(formatArabic("تفاصيل الرحلة"), { align: "center" })
      .moveDown(1.5);

    const tableData = [
      { field: "اسم العميل", value: trip.customerName },
      { field: "رقم الهاتف", value: trip.customerPhone },
      { field: "تاريخ الرحلة", value: formatArabicDate(trip.tripDate) },
      { field: "نوع الرحلة", value: trip.tripType },
      { field: "المسار", value: trip.path },
      { field: "نوع السيارة", value: trip.carType },
      { field: "السعر التجاري", value: `${trip.commercialPrice || 0} جنيه` },
      { field: "المبلغ المدفوع", value: `${trip.paidAmount || 0} جنيه` },
      { field: "التحصيل", value: `${trip.collection || 0} جنيه` },
      { field: "العمولة", value: `${trip.commission || 0} جنيه` },
      { field: "اسم السائق", value: trip.driverName },
      { field: "رقم السائق", value: trip.driverPhone },
      { field: "الصنف", value: trip.supplier?.name },
      {
        field: "الموظف المسؤول",
        value: trip.assignedEmployee
          ? `${trip.assignedEmployee.name} (${trip.assignedEmployee.position})`
          : "—",
      },
      {
        field: "حالة التسوية",
        value: trip.isSettled ? "مكتملة" : "غير مكتملة",
      },
    ];

    const pageWidth = doc.page.width - 100;
    const col1Width = pageWidth * 0.4;
    const col2Width = pageWidth * 0.6;
    const rowHeight = 30;
    const padding = 10;
    const startX = 50;
    const startY = 150;

    // Header Row
    doc
      .font("ArabicBold")
      .fontSize(14)
      .fillColor("#ffffff")
      .rect(startX + col1Width, startY, col2Width, rowHeight)
      .fill("#2c3e50")
      .text(
        formatArabic("الحقل"),
        startX + col1Width + padding,
        startY + padding,
        {
          width: col2Width - 2 * padding,
          align: "right",
        }
      );

    doc
      .rect(startX, startY, col1Width, rowHeight)
      .fill("#2c3e50")
      .text(formatArabic("القيمة"), startX + padding, startY + padding, {
        width: col1Width - 2 * padding,
        align: "right", // ✅ القيمة من اليمين لليسار
      });

    // Table Rows
    doc.font("Arabic").fontSize(12);

    tableData.forEach((row, i) => {
      const y = startY + (i + 1) * rowHeight;
      const bgColor = i % 2 === 0 ? "#f8f9fa" : "#ffffff";

      doc.rect(startX + col1Width, y, col2Width, rowHeight).fill(bgColor);
      doc.rect(startX, y, col1Width, rowHeight).fill(bgColor);

      doc.rect(startX + col1Width, y, col2Width, rowHeight).stroke("#dee2e6");
      doc.rect(startX, y, col1Width, rowHeight).stroke("#dee2e6");

      doc
        .fillColor("#2c3e50")
        .text(
          formatArabic(row.field),
          startX + col1Width + padding,
          y + padding,
          {
            width: col2Width - 2 * padding,
            align: "right",
          }
        );

      doc
        .fillColor("#34495e")
        .text(formatArabic(row.value), startX + padding, y + padding, {
          width: col1Width - 2 * padding,
          align: "right", // ✅ عرض القيمة من اليمين
        });
    });

    doc.end();
  } catch (err) {
    console.error("PDF Export Failed:", err);
    if (!res.headersSent) {
      res.status(500).json({
        error: formatArabic("فشل في تصدير الملف"),
        details:
          process.env.NODE_ENV === "development" ? err.message : undefined,
      });
    }
    if (doc && !doc.ended) doc.end();
  }
};
