const mongoose = require("mongoose");
const crypto = require("crypto");

const STAGES = ["new", "contacted", "touring", "offer", "closed_won", "closed_lost"];
const SOURCES = ["website", "facebook", "instagram", "olx", "zameen", "referral", "walk_in", "whatsapp", "call", "other"];

const leadSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },

    name: { type: String, required: [true, "Lead name is required"], trim: true, maxlength: 80 },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },

    source: { type: String, enum: SOURCES, default: "other" },
    stage: { type: String, enum: STAGES, default: "new", index: true },

    propertyInterest: { type: String, trim: true, maxlength: 200 }, // e.g. "3-bed apartment, DHA Phase 6"
    budgetMin: { type: Number },
    budgetMax: { type: Number },
    city: { type: String, trim: true, default: "Karachi" },

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    tags: [{ type: String, trim: true }],

    // 0-100 heuristic score — recalculated on activity (basic rules in Phase 2, AI-assisted later)
    score: { type: Number, default: 30, min: 0, max: 100 },

    lastContactedAt: { type: Date, default: null },
    nextFollowUpAt: { type: Date, default: null },

    interestedProperties: [{ type: mongoose.Schema.Types.ObjectId, ref: "Property" }],

    // Unique token for the read-only client portal link — never exposed except via that link
    portalToken: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(12).toString("hex"),
      index: true,
    },

    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

leadSchema.index({ agency: 1, stage: 1 });
leadSchema.index({ agency: 1, name: "text", phone: "text", email: "text" });

leadSchema.statics.STAGES = STAGES;
leadSchema.statics.SOURCES = SOURCES;

module.exports = mongoose.model("Lead", leadSchema);
