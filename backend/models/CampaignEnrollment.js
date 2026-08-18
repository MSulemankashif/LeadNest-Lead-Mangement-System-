const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true, index: true },

    currentStepIndex: { type: Number, default: 0 }, // index into campaign.steps of the NEXT step to send
    status: {
      type: String,
      enum: ["active", "completed", "stopped_reply", "stopped_manual", "stopped_stage_change"],
      default: "active",
      index: true,
    },

    nextSendAt: { type: Date, required: true, index: true },
    lastSentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// A lead can only be actively enrolled in a given campaign once at a time
enrollmentSchema.index({ campaign: 1, lead: 1, status: 1 });

module.exports = mongoose.model("CampaignEnrollment", enrollmentSchema);
