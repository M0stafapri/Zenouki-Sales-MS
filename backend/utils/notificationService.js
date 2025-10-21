const AuditLog = require("../models/AuditLog");

/**
 * إنشاء سجل تدقيق مع إشعار Real-time إن وُجد.
 *
 * @param {Object} options
 * @param {ObjectId} options.actor - رقم تعريف المستخدم (الموظف) الذي قام بالعملية
 * @param {String} [options.actorName] - الاسم لعرضه في الـ notification (اختياري)
 * @param {String} options.action - نوع العملية مثل CREATE_EMPLOYEE
 * @param {ObjectId} options.target - الكيان الذي تأثّر (مثل الموظف أو الصنف)
 * @param {Object} [options.changes] - التغييرات التي تمت
 * @param {Object} [options.metadata] - معلومات إضافية (optional)
 * @param {String} [options.module] - اسم الوحدة التي تمت بها العملية (مثال: "الموظفين")
 */
exports.createAuditLogWithNotify = async ({
  actor,
  actorName = "مستخدم",
  action,
  target,
  changes = null,
  metadata = null,
  module = "النظام",
}) => {
  // 📝 حفظ في Audit Log
  await AuditLog.create({
    actor,
    action,
    target,
    changes,
    metadata,
  });

  // 📡 إرسال Real-time notification للمديرين فقط
  if (global.io) {
    for (const [_, socket] of global.io.sockets.sockets) {
      if (socket.role === "مدير") {
        socket.emit("auditEvent", {
          actor: actorName,
          action,
          module,
          target,
          timestamp: new Date(),
        });
      }
    }
  }
};
