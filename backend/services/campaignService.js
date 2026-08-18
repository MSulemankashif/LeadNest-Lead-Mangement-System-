const Campaign = require("../models/Campaign");
const CampaignEnrollment = require("../models/CampaignEnrollment");
const EmailTemplate = require("../models/EmailTemplate");
const EmailLog = require("../models/EmailLog");
const Lead = require("../models/Lead");
const Agency = require("../models/Agency");
const User = require("../models/User");
const Activity = require("../models/Activity");
const sendEmail = require("../utils/sendEmail");
const { renderMergeFields, buildMergeContext } = require("../utils/mergeFields");
const { buildTrackedHtml } = require("../utils/emailTracking");

const API_URL = process.env.API_URL || "http://localhost:5000";

/**
 * Enrolls a lead into a campaign, unless they're already actively enrolled in it.
 * Schedules the first step according to its delayDays (0 = send on next scheduler tick).
 */
const enrollLead = async ({ campaignId, leadId, agencyId }) => {
  const campaign = await Campaign.findOne({ _id: campaignId, agency: agencyId });
  if (!campaign || !campaign.isActive) return null;

  const existing = await CampaignEnrollment.findOne({ campaign: campaignId, lead: leadId, status: "active" });
  if (existing) return existing;

  const firstStep = campaign.steps[0];
  const nextSendAt = new Date(Date.now() + (firstStep.delayDays || 0) * 24 * 60 * 60 * 1000);

  return CampaignEnrollment.create({
    agency: agencyId,
    campaign: campaignId,
    lead: leadId,
    currentStepIndex: 0,
    nextSendAt,
  });
};

/**
 * Checks all active campaigns for a matching auto-enrollment trigger stage
 * and enrolls the lead if one matches. Called when a lead's stage changes.
 */
const autoEnrollOnStageChange = async ({ leadId, agencyId, newStage }) => {
  const matchingCampaigns = await Campaign.find({ agency: agencyId, isActive: true, triggerStage: newStage });
  const results = [];
  for (const campaign of matchingCampaigns) {
    const enrollment = await enrollLead({ campaignId: campaign._id, leadId, agencyId });
    if (enrollment) results.push({ campaignName: campaign.name, enrollment });
  }
  return results;
};

/**
 * Sends one campaign step's email to a lead and logs it for tracking.
 */
const sendStepEmail = async ({ campaign, step, lead, agency, enrollment }) => {
  const template = await EmailTemplate.findById(step.template);
  if (!template) throw new Error("Template not found for campaign step.");

  const agent = lead.assignedTo ? await User.findById(lead.assignedTo) : null;
  const context = buildMergeContext({ lead, agency, agent });

  const subject = renderMergeFields(template.subject, context);
  const plainBody = renderMergeFields(template.body, context);

  const log = await EmailLog.create({
    agency: agency._id,
    lead: lead._id,
    campaign: campaign._id,
    enrollment: enrollment._id,
    template: template._id,
    subject,
    body: plainBody,
  });

  const html = buildTrackedHtml({ plainText: plainBody, trackingId: log.trackingId, apiUrl: API_URL });

  try {
    await sendEmail({ to: lead.email, subject, html, text: plainBody });
  } catch (err) {
    log.status = "failed";
    log.errorMessage = err.message;
    await log.save();
    throw err;
  }

  await Activity.create({
    agency: agency._id,
    lead: lead._id,
    type: "email",
    content: `Campaign email sent: "${subject}" (${campaign.name})`,
    actorIsAI: false,
  });

  return log;
};

/**
 * Advances an enrollment to its next step, or marks it completed.
 */
const advanceEnrollment = async (enrollment, campaign) => {
  const nextIndex = enrollment.currentStepIndex + 1;

  if (nextIndex >= campaign.steps.length) {
    enrollment.status = "completed";
    enrollment.lastSentAt = new Date();
    await enrollment.save();
    return;
  }

  const nextStep = campaign.steps[nextIndex];
  enrollment.currentStepIndex = nextIndex;
  enrollment.lastSentAt = new Date();
  enrollment.nextSendAt = new Date(Date.now() + (nextStep.delayDays || 0) * 24 * 60 * 60 * 1000);
  await enrollment.save();
};

/**
 * Core scheduler tick: finds all enrollments due to send and processes them.
 * Safe to call repeatedly (e.g. every 5 minutes via cron).
 */
const processDueEnrollments = async () => {
  const due = await CampaignEnrollment.find({
    status: "active",
    nextSendAt: { $lte: new Date() },
  }).limit(50);

  let sent = 0;
  let failed = 0;

  for (const enrollment of due) {
    try {
      const campaign = await Campaign.findById(enrollment.campaign);
      if (!campaign || !campaign.isActive) {
        enrollment.status = "stopped_manual";
        await enrollment.save();
        continue;
      }

      const lead = await Lead.findById(enrollment.lead);
      if (!lead || lead.isArchived || !lead.email) {
        enrollment.status = "stopped_manual";
        await enrollment.save();
        continue;
      }

      const agency = await Agency.findById(enrollment.agency);
      const step = campaign.steps[enrollment.currentStepIndex];

      await sendStepEmail({ campaign, step, lead, agency, enrollment });
      await advanceEnrollment(enrollment, campaign);
      sent += 1;
    } catch (err) {
      console.error(`[LeadNest] Campaign send failed for enrollment ${enrollment._id}:`, err.message);
      failed += 1;
    }
  }

  return { processed: due.length, sent, failed };
};

/**
 * Called when a lead replies (via email tracking webhook / simulated reply).
 * Stops any active enrollments configured to stop on reply.
 */
const stopEnrollmentsOnReply = async ({ leadId, agencyId }) => {
  const campaigns = await Campaign.find({ agency: agencyId, stopOnReply: true }).select("_id");
  const campaignIds = campaigns.map((c) => c._id);

  await CampaignEnrollment.updateMany(
    { lead: leadId, agency: agencyId, campaign: { $in: campaignIds }, status: "active" },
    { status: "stopped_reply" }
  );
};

module.exports = {
  enrollLead,
  autoEnrollOnStageChange,
  processDueEnrollments,
  stopEnrollmentsOnReply,
};
