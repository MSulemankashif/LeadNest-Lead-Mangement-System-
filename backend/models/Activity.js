const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true, index: true },

    type: {
      type: String,
      enum: ["note", "call", "status_change", "email", "whatsapp", "sms", "ai_note", "ai_reply", "assignment"],
      required: true,
    },

    content: { type: String, required: true, trim: true, maxlength: 2000 },

    // Who logged it: a real user, or null if the AI agent did it
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    actorIsAI: { type: Boolean, default: false },

    meta: { type: mongoose.Schema.Types.Mixed, default: {} }, // e.g. { fromStage, toStage } for status_change
  },
  { timestamps: true }
);

activitySchema.index({ lead: 1, createdAt: -1 });

module.exports = mongoose.model("Activity", activitySchema);
