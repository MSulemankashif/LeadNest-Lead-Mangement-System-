const asyncHandler = require("express-async-handler");
const AutomationSettings = require("../models/AutomationSettings");

// ------------------------------------------------------------------
// @desc    Get this agency's AI automation settings
// @route   GET /api/automation/settings
// @access  Private
// ------------------------------------------------------------------
exports.getSettings = asyncHandler(async (req, res) => {
  let settings = await AutomationSettings.findOne({ agency: req.user.agency });
  if (!settings) settings = await AutomationSettings.create({ agency: req.user.agency });

  res.status(200).json({ success: true, settings });
});

// ------------------------------------------------------------------
// @desc    Update AI automation settings
// @route   PATCH /api/automation/settings
// @access  Private (owner, admin)
// ------------------------------------------------------------------
exports.updateSettings = asyncHandler(async (req, res) => {
  const allowed = ["aiDraftingEnabled", "autoSend", "tone", "businessName", "signature", "customInstructions"];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const settings = await AutomationSettings.findOneAndUpdate(
    { agency: req.user.agency },
    updates,
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({ success: true, message: "Automation settings updated.", settings });
});
