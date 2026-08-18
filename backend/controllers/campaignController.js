const asyncHandler = require("express-async-handler");
const Campaign = require("../models/Campaign");
const CampaignEnrollment = require("../models/CampaignEnrollment");
const EmailLog = require("../models/EmailLog");
const Lead = require("../models/Lead");
const { enrollLead } = require("../services/campaignService");

// @desc    List campaigns with basic enrollment stats
// @route   GET /api/campaigns
exports.getCampaigns = asyncHandler(async (req, res) => {
  const campaigns = await Campaign.find({ agency: req.user.agency })
    .populate("steps.template", "name subject")
    .sort({ createdAt: -1 });

  const campaignsWithStats = await Promise.all(
    campaigns.map(async (c) => {
      const [active, completed] = await Promise.all([
        CampaignEnrollment.countDocuments({ campaign: c._id, status: "active" }),
        CampaignEnrollment.countDocuments({ campaign: c._id, status: "completed" }),
      ]);
      return { ...c.toObject(), stats: { active, completed } };
    })
  );

  res.status(200).json({ success: true, campaigns: campaignsWithStats });
});

// @desc    Get one campaign with full enrollment list + email log stats
// @route   GET /api/campaigns/:id
exports.getCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findOne({ _id: req.params.id, agency: req.user.agency }).populate(
    "steps.template",
    "name subject"
  );
  if (!campaign) {
    res.status(404);
    throw new Error("Campaign not found.");
  }

  const enrollments = await CampaignEnrollment.find({ campaign: campaign._id })
    .populate("lead", "name email stage")
    .sort({ createdAt: -1 });

  const logs = await EmailLog.find({ campaign: campaign._id }).sort({ sentAt: -1 }).limit(100);

  const stats = {
    totalEnrolled: enrollments.length,
    active: enrollments.filter((e) => e.status === "active").length,
    completed: enrollments.filter((e) => e.status === "completed").length,
    stoppedOnReply: enrollments.filter((e) => e.status === "stopped_reply").length,
    emailsSent: logs.length,
    opened: logs.filter((l) => l.openedAt).length,
    clicked: logs.filter((l) => l.clickedAt).length,
  };

  res.status(200).json({ success: true, campaign, enrollments, logs, stats });
});

// @desc    Create a campaign (sequence)
// @route   POST /api/campaigns
exports.createCampaign = asyncHandler(async (req, res) => {
  const { name, description, triggerStage, steps, stopOnReply } = req.body;

  if (!name || !Array.isArray(steps) || steps.length === 0) {
    res.status(400);
    throw new Error("Name and at least one step are required.");
  }

  const orderedSteps = steps.map((s, i) => ({
    order: i,
    delayDays: Number(s.delayDays) || 0,
    template: s.template,
  }));

  const campaign = await Campaign.create({
    agency: req.user.agency,
    name,
    description,
    triggerStage: triggerStage || "manual",
    steps: orderedSteps,
    stopOnReply: stopOnReply !== false,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, message: "Campaign created.", campaign });
});

// @desc    Update campaign (name, description, steps, trigger, active state)
// @route   PATCH /api/campaigns/:id
exports.updateCampaign = asyncHandler(async (req, res) => {
  const allowed = ["name", "description", "triggerStage", "isActive", "stopOnReply"];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  if (req.body.steps) {
    updates.steps = req.body.steps.map((s, i) => ({
      order: i,
      delayDays: Number(s.delayDays) || 0,
      template: s.template,
    }));
  }

  const campaign = await Campaign.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    updates,
    { new: true, runValidators: true }
  );

  if (!campaign) {
    res.status(404);
    throw new Error("Campaign not found.");
  }

  res.status(200).json({ success: true, message: "Campaign updated.", campaign });
});

// @desc    Manually enroll a lead into a campaign
// @route   POST /api/campaigns/:id/enroll
exports.enrollLeadInCampaign = asyncHandler(async (req, res) => {
  const { leadId } = req.body;

  const lead = await Lead.findOne({ _id: leadId, agency: req.user.agency });
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }
  if (!lead.email) {
    res.status(400);
    throw new Error("This lead has no email address — add one before enrolling them.");
  }

  const enrollment = await enrollLead({ campaignId: req.params.id, leadId, agencyId: req.user.agency });
  if (!enrollment) {
    res.status(400);
    throw new Error("Could not enroll — campaign may be inactive or lead already enrolled.");
  }

  res.status(201).json({ success: true, message: `${lead.name} enrolled.`, enrollment });
});

// @desc    Manually stop an enrollment
// @route   PATCH /api/campaigns/enrollments/:enrollmentId/stop
exports.stopEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await CampaignEnrollment.findOneAndUpdate(
    { _id: req.params.enrollmentId, agency: req.user.agency, status: "active" },
    { status: "stopped_manual" },
    { new: true }
  );
  if (!enrollment) {
    res.status(404);
    throw new Error("Active enrollment not found.");
  }
  res.status(200).json({ success: true, message: "Enrollment stopped." });
});

// @desc    Delete a campaign (only if nothing is actively enrolled)
// @route   DELETE /api/campaigns/:id
exports.deleteCampaign = asyncHandler(async (req, res) => {
  const activeCount = await CampaignEnrollment.countDocuments({ campaign: req.params.id, status: "active" });
  if (activeCount > 0) {
    res.status(400);
    throw new Error(`Deactivate the campaign first — ${activeCount} lead(s) are still actively enrolled.`);
  }

  const campaign = await Campaign.findOneAndDelete({ _id: req.params.id, agency: req.user.agency });
  if (!campaign) {
    res.status(404);
    throw new Error("Campaign not found.");
  }

  res.status(200).json({ success: true, message: "Campaign deleted." });
});
