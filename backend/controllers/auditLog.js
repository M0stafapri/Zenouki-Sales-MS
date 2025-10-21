const AuditLog = require("../models/AuditLog");
const asyncHandler = require("express-async-handler");

exports.getAuditLogs = asyncHandler(async (req, res) => {
  const { actor, action, from, to, page = 1, limit = 10 } = req.query;
  const logsData = await AuditLog.filterLogs(
    { actor, action, from, to },
    Number(page),
    Number(limit)
  );

  res.status(200).json({
    status: "success",
    ...logsData,
  });
});
