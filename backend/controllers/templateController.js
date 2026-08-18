const asyncHandler = require("express-async-handler");
const EmailTemplate = require("../models/EmailTemplate");
const { AVAILABLE_MERGE_FIELDS } = require("../utils/mergeFields");

// @desc    List templates
// @route   GET /api/templates
exports.getTemplates = asyncHandler(async (req, res) => {
  const templates = await EmailTemplate.find({ agency: req.user.agency, isArchived: false }).sort({
    createdAt: -1,
  });
  res.status(200).json({ success: true, templates, mergeFields: AVAILABLE_MERGE_FIELDS });
});

// @desc    Create template
// @route   POST /api/templates
exports.createTemplate = asyncHandler(async (req, res) => {
  const { name, subject, body, category } = req.body;
  if (!name || !subject || !body) {
    res.status(400);
    throw new Error("Name, subject and body are required.");
  }

  const template = await EmailTemplate.create({
    agency: req.user.agency,
    name,
    subject,
    body,
    category,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, message: "Template created.", template });
});

// @desc    Update template
// @route   PATCH /api/templates/:id
exports.updateTemplate = asyncHandler(async (req, res) => {
  const allowed = ["name", "subject", "body", "category"];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const template = await EmailTemplate.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    updates,
    { new: true, runValidators: true }
  );

  if (!template) {
    res.status(404);
    throw new Error("Template not found.");
  }

  res.status(200).json({ success: true, message: "Template updated.", template });
});

// @desc    Archive template
// @route   DELETE /api/templates/:id
exports.archiveTemplate = asyncHandler(async (req, res) => {
  const template = await EmailTemplate.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    { isArchived: true },
    { new: true }
  );
  if (!template) {
    res.status(404);
    throw new Error("Template not found.");
  }
  res.status(200).json({ success: true, message: "Template archived." });
});
