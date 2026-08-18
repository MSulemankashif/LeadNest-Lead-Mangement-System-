const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true, index: true },

    channel: { type: String, enum: ["whatsapp", "sms", "email"], required: true },
    direction: { type: String, enum: ["inbound", "outbound"], required: true },

    body: { type: String, required: true, trim: true, maxlength: 4000 },

    // AI-generated reply suggestion, populated for inbound messages awaiting a reply
    aiDraftReply: { type: String, default: "" },
    aiDraftGeneratedAt: { type: Date, default: null },

    status: {
      type: String,
      enum: ["pending", "draft_ready", "replied", "auto_sent"],
      default: "pending",
    },

    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ agency: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Message", messageSchema);
