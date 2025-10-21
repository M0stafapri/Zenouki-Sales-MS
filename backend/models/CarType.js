const mongoose = require("mongoose");

const carTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "اسم المندوب مطلوب"],
    unique: true,
    trim: true,
  },
});

module.exports = mongoose.model("CarType", carTypeSchema);
