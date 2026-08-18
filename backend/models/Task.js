const mongoose = require("mongoose");

const TYPES = ["call", "email", "showing", "meeting", "other"];

const taskSchema = new mongoose.Schema(
  {
    agency: { type: mongoose.Schema.Types.ObjectId, ref: "Agency", required: true, index: true },

    title: { type: String, required: [true, "Task title is required"], trim: true, maxlength: 150 },
    type: { type: String, enum: TYPES, default: "call" },
    notes: { type: String, trim: true, maxlength: 1000 },

    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null, index: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", default: null },

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    dueDate: { type: Date, required: true, index: true },
    completed: { type: Boolean, default: false, index: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.statics.TYPES = TYPES;

module.exports = mongoose.model("Task", taskSchema);
