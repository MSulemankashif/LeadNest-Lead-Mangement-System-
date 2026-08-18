const mongoose = require("mongoose");

const automationSettingsSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, unique: true },

    // Whether the AI is even allowed to draft replies
    aiDraftingEnabled: { type: Boolean, default: true },

    // Per-channel auto-send: if true, AI's draft is sent WITHOUT human approval.
    // Defaults to false everywhere — safer default, owner opts in per channel.
    autoSend: {
      whatsapp: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
      email: { type: Boolean, default: false },
    },

    tone: {
      type: String,
      enum: ["professional", "friendly", "concise"],
      default: "friendly",
    },

    businessName: { type: String, default: "" },
    signature: { type: String, default: "" }, // appended to outgoing messages, e.g. "— Al-Habib Estates"

    // Freeform instructions the owner can give the AI agent, injected into its system prompt
    customInstructions: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AutomationSettings", automationSettingsSchema);
