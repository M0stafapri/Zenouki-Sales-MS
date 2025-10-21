const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary,
  params: (req, file) => ({
    folder: `erp-system/${req.uploadFolder}`,
    public_id: `${file.fieldname}-${Date.now()}`,
    resource_type: "auto",
  }),
});

const upload = multer({ storage });

const createUploader = (uploadFolder) => {
  return {
    upload: (req, res, next) => {
      req.uploadFolder = uploadFolder;
      upload.fields([
        { name: "idDocument", maxCount: 1 },
        { name: "cv", maxCount: 1 },
        { name: "paymentProof", maxCount: 1 },
      ])(req, res, next);
    },
  };
};

module.exports = createUploader;