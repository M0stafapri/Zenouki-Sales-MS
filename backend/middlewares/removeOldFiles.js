const cloudinary = require("../config/cloudinary");

/**
 * Middleware to delete old Cloudinary files if replaced during update
 * @param {Array<string>} fields - List of file fields to check (e.g., ["cv", "idDocument"])
 */
const removeOldFiles = (fields) => async (req, res, next) => {
  try {
    const existing = req.existingData || {};
    const uploaded = req.files || {};

    for (const field of fields) {
      const newFile = uploaded?.[field]?.[0];
      const oldUrl = existing?.[field];

      if (newFile && oldUrl && oldUrl.includes("cloudinary.com")) {
        const publicIdMatch = oldUrl.match(/\/([^/]+)\.[a-z]+$/i);
        const publicId = publicIdMatch?.[1];
        if (publicId) {
          const folder = `erp-system/${req.uploadFolder}`;
          await cloudinary.uploader.destroy(`${folder}/${publicId}`, {
            resource_type: "auto",
          });
        }
      }
    }

    next();
  } catch (err) {
    console.error("❌ Failed to delete old files:", err);
    next(); // Continue even if deletion fails
  }
};

module.exports = removeOldFiles;