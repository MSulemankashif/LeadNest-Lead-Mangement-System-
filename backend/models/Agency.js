const mongoose = require("mongoose");

const agencySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Agency name is required"],
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    city: { type: String, default: "Karachi", trim: true },
    phone: { type: String, trim: true },
    plan: {
      type: String,
      enum: ["free", "pro", "agency"],
      default: "free",
    },
    // Simple per-plan limits, enforced in controllers
    limits: {
      maxAgents: { type: Number, default: 3 },
      maxLeads: { type: Number, default: 200 },
      maxEmailsPerMonth: { type: Number, default: 500 },
    },
    logoUrl: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Agency", agencySchema);
