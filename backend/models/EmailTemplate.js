const mongoose = require("mongoose");

const emailTemplateSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 100 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true }, // plain text with {{mergeField}} tokens; newlines preserved

    category: {
      type: String,
      enum: ["welcome", "follow_up", "listing_share", "reminder", "closing", "other"],
      default: "other",
    },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmailTemplate", emailTemplateSchema);
