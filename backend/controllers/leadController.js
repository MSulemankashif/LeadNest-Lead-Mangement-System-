const asyncHandler = require("express-async-handler");
const Lead = require("../models/Lead");
const Activity = require("../models/Activity");
const Agency = require("../models/Agency");
const { autoEnrollOnStageChange } = require("../services/campaignService");

// ------------------------------------------------------------------
// @desc    List leads with filters + pagination
// @route   GET /api/leads?stage=&search=&assignedTo=&page=&limit=
// @access  Private
// ------------------------------------------------------------------
exports.getLeads = asyncHandler(async (req, res) => {
  const { stage, search, assignedTo, city, page = 1, limit = 25 } = req.query;

  const filter = { agency: req.user.agency, isArchived: false };
  if (stage) filter.stage = stage;
  if (city) filter.city = new RegExp(city, "i");
  if (assignedTo) filter.assignedTo = assignedTo;

  // Agents only see their own assigned leads; owners/admins see everything
  if (req.user.role === "agent") {
    filter.assignedTo = req.user._id;
  }

  if (search) {
    filter.$or = [
      { name: new RegExp(search, "i") },
      { phone: new RegExp(search, "i") },
      { email: new RegExp(search, "i") },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate("assignedTo", "name")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Lead.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    leads,
    pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) },
  });
});

// ------------------------------------------------------------------
// @desc    Pipeline summary — counts per stage (for kanban/board view)
// @route   GET /api/leads/pipeline-summary
// @access  Private
// ------------------------------------------------------------------
exports.getPipelineSummary = asyncHandler(async (req, res) => {
  const filter = { agency: req.user.agency, isArchived: false };
  if (req.user.role === "agent") filter.assignedTo = req.user._id;

  const counts = await Lead.aggregate([{ $match: filter }, { $group: { _id: "$stage", count: { $sum: 1 } } }]);

  const summary = Lead.STAGES.reduce((acc, stage) => {
    acc[stage] = counts.find((c) => c._id === stage)?.count || 0;
    return acc;
  }, {});

  res.status(200).json({ success: true, summary });
});

// ------------------------------------------------------------------
// @desc    Get a single lead with activity timeline
// @route   GET /api/leads/:id
// @access  Private
// ------------------------------------------------------------------
exports.getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, agency: req.user.agency })
    .populate("assignedTo", "name email")
    .populate("interestedProperties", "title price status");

  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  const activities = await Activity.find({ lead: lead._id, agency: req.user.agency })
    .populate("actor", "name")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, lead, activities });
});

// ------------------------------------------------------------------
// @desc    Create a lead
// @route   POST /api/leads
// @access  Private
// ------------------------------------------------------------------
exports.createLead = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.user.agency);
  const leadCount = await Lead.countDocuments({ agency: agency._id });
  if (leadCount >= agency.limits.maxLeads) {
    res.status(403);
    throw new Error(`Your ${agency.plan} plan allows up to ${agency.limits.maxLeads} leads. Upgrade to add more.`);
  }

  const { name, phone, email, source, propertyInterest, budgetMin, budgetMax, city, assignedTo, tags } = req.body;

  if (!name) {
    res.status(400);
    throw new Error("Lead name is required.");
  }

  const lead = await Lead.create({
    agency: req.user.agency,
    name,
    phone,
    email,
    source,
    propertyInterest,
    budgetMin,
    budgetMax,
    city,
    assignedTo: assignedTo || (req.user.role === "agent" ? req.user._id : null),
    createdBy: req.user._id,
    tags,
  });

  await Activity.create({
    agency: req.user.agency,
    lead: lead._id,
    type: "note",
    content: `Lead created${source ? ` from ${source}` : ""}.`,
    actor: req.user._id,
  });

  res.status(201).json({ success: true, message: "Lead created.", lead });
});

// ------------------------------------------------------------------
// @desc    Update lead fields
// @route   PATCH /api/leads/:id
// @access  Private
// ------------------------------------------------------------------
exports.updateLead = asyncHandler(async (req, res) => {
  const allowed = [
    "name", "phone", "email", "source", "propertyInterest",
    "budgetMin", "budgetMax", "city", "tags", "nextFollowUpAt",
  ];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const lead = await Lead.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    updates,
    { new: true, runValidators: true }
  );

  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  res.status(200).json({ success: true, message: "Lead updated.", lead });
});

// ------------------------------------------------------------------
// @desc    Change pipeline stage
// @route   PATCH /api/leads/:id/stage
// @access  Private
// ------------------------------------------------------------------
exports.updateStage = asyncHandler(async (req, res) => {
  const { stage } = req.body;
  if (!Lead.STAGES.includes(stage)) {
    res.status(400);
    throw new Error("Invalid pipeline stage.");
  }

  const lead = await Lead.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  const fromStage = lead.stage;
  lead.stage = stage;
  await lead.save();

  await Activity.create({
    agency: req.user.agency,
    lead: lead._id,
    type: "status_change",
    content: `Stage changed from "${fromStage}" to "${stage}".`,
    actor: req.user._id,
    meta: { fromStage, toStage: stage },
  });

  // Auto-enroll into any campaigns triggered by this stage
  try {
    const enrolled = await autoEnrollOnStageChange({ leadId: lead._id, agencyId: req.user.agency, newStage: stage });
    for (const e of enrolled) {
      await Activity.create({
        agency: req.user.agency,
        lead: lead._id,
        type: "note",
        content: `Auto-enrolled into email campaign "${e.campaignName}".`,
        actor: req.user._id,
      });
    }
  } catch (err) {
    console.error("[LeadNest] Campaign auto-enroll failed:", err.message);
  }

  res.status(200).json({ success: true, message: "Stage updated.", lead });
});

// ------------------------------------------------------------------
// @desc    Assign lead to an agent
// @route   PATCH /api/leads/:id/assign
// @access  Private (owner, admin)
// ------------------------------------------------------------------
exports.assignLead = asyncHandler(async (req, res) => {
  const { userId } = req.body;

  const lead = await Lead.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    { assignedTo: userId || null },
    { new: true }
  ).populate("assignedTo", "name");

  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  await Activity.create({
    agency: req.user.agency,
    lead: lead._id,
    type: "assignment",
    content: userId ? `Assigned to ${lead.assignedTo?.name || "an agent"}.` : "Unassigned.",
    actor: req.user._id,
  });

  res.status(200).json({ success: true, message: "Lead assignment updated.", lead });
});

// ------------------------------------------------------------------
// @desc    Add a manual note to a lead
// @route   POST /api/leads/:id/notes
// @access  Private
// ------------------------------------------------------------------
exports.addNote = asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content) {
    res.status(400);
    throw new Error("Note content is required.");
  }

  const lead = await Lead.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  const activity = await Activity.create({
    agency: req.user.agency,
    lead: lead._id,
    type: "note",
    content,
    actor: req.user._id,
  });

  lead.lastContactedAt = new Date();
  await lead.save();

  res.status(201).json({ success: true, message: "Note added.", activity });
});

// ------------------------------------------------------------------
// @desc    Archive (soft delete) a lead
// @route   DELETE /api/leads/:id
// @access  Private (owner, admin)
// ------------------------------------------------------------------
exports.archiveLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    { isArchived: true },
    { new: true }
  );

  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  res.status(200).json({ success: true, message: "Lead archived." });
});
