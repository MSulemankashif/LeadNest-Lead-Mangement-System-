const mongoose = require("mongoose");
const crypto = require("crypto");

const emailLogSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true, index: true },

    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "CampaignEnrollment", default: null },
    template: { type: mongoose.Schema.Types.ObjectId, ref: "EmailTemplate", default: null },

    trackingId: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(16).toString("hex"),
      index: true,
    },

    subject: { type: String, required: true },
    body: { type: String, required: true }, // rendered (merge fields already resolved)

    status: {
      type: String,
      enum: ["sent", "failed", "opened", "clicked", "replied"],
      default: "sent",
    },

    sentAt: { type: Date, default: Date.now },
    openedAt: { type: Date, default: null },
    openCount: { type: Number, default: 0 },
    clickedAt: { type: Date, default: null },
    clickCount: { type: Number, default: 0 },
    repliedAt: { type: Date, default: null },

    errorMessage: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmailLog", emailLogSchema);
