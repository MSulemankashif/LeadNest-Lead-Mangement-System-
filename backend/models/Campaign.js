const mongoose = require("mongoose");

const stepSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true },
    delayDays: { type: Number, required: true, default: 0, min: 0 }, // days after previous step (0 = immediately on enrollment)
    template: { type: mongoose.Schema.Types.ObjectId, ref: "EmailTemplate", required: true },
  },
  { _id: false }
);

const campaignSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 300 },

    // Auto-enrollment trigger: when a lead enters this stage, they're enrolled automatically.
    // "manual" means leads are only added by hand from the Leads page.
    triggerStage: {
      type: String,
      enum: ["new", "contacted", "touring", "offer", "closed_won", "closed_lost", "manual"],
      default: "manual",
    },

    steps: {
      type: [stepSchema],
      validate: {
        validator: (arr) => arr.length > 0 && arr.length <= 10,
        message: "A campaign needs between 1 and 10 steps.",
      },
    },

    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    stopOnReply: { type: Boolean, default: true }, // if a lead replies, exit them from the sequence
  },
  { timestamps: true }
);

module.exports = mongoose.model("Campaign", campaignSchema);
