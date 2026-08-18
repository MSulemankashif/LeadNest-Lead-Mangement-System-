const mongoose = require("mongoose");

const TYPES = ["apartment", "house", "plot", "commercial", "other"];
const STATUSES = ["available", "reserved", "sold", "rented"];

const propertySchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },

    title: { type: String, required: [true, "Title is required"], trim: true, maxlength: 150 },
    type: { type: String, enum: TYPES, default: "apartment" },
    status: { type: String, enum: STATUSES, default: "available", index: true },

    price: { type: Number, required: true, min: 0 },
    address: { type: String, trim: true, maxlength: 200 },
    city: { type: String, trim: true, default: "Karachi" },

    bedrooms: { type: Number, min: 0 },
    bathrooms: { type: Number, min: 0 },
    areaSqft: { type: Number, min: 0 },

    description: { type: String, trim: true, maxlength: 2000 },
    images: [{ type: String, trim: true }], // image URLs

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

propertySchema.index({ agency: 1, status: 1 });
propertySchema.index({ agency: 1, title: "text", address: "text", city: "text" });

propertySchema.statics.TYPES = TYPES;
propertySchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Property", propertySchema);
