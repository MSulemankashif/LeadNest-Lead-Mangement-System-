const asyncHandler = require("express-async-handler");
const Message = require("../models/Message");
const Lead = require("../models/Lead");
const Activity = require("../models/Activity");
const AutomationSettings = require("../models/AutomationSettings");
const { generateReplyDraft } = require("../services/aiService");

const getOrCreateSettings = async (agencyId) => {
  let settings = await AutomationSettings.findOne({ agency: agencyId });
  if (!settings) settings = await AutomationSettings.create({ agency: agencyId });
  return settings;
};

// ------------------------------------------------------------------
// @desc    List inbox messages (filterable by status/channel)
// @route   GET /api/messages?status=&channel=
// @access  Private
// ------------------------------------------------------------------
exports.getMessages = asyncHandler(async (req, res) => {
  const { status, channel, leadId } = req.query;
  const filter = { agency: req.user.agency };
  if (status) filter.status = status;
  if (channel) filter.channel = channel;
  if (leadId) filter.lead = leadId;

  const messages = await Message.find(filter)
    .populate("lead", "name phone stage")
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json({ success: true, messages });
});

// ------------------------------------------------------------------
// @desc    Simulate an inbound message arriving from a lead (for demo/testing,
//          and as the hook point a real WhatsApp/SMS/email webhook would call)
// @route   POST /api/messages/inbound
// @access  Private
// ------------------------------------------------------------------
exports.receiveInboundMessage = asyncHandler(async (req, res) => {
  const { leadId, channel, body } = req.body;

  if (!leadId || !channel || !body) {
    res.status(400);
    throw new Error("leadId, channel and body are required.");
  }

  const lead = await Lead.findOne({ _id: leadId, agency: req.user.agency });
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  const message = await Message.create({
    agency: req.user.agency,
    lead: lead._id,
    channel,
    direction: "inbound",
    body,
    status: "pending",
  });

  const settings = await getOrCreateSettings(req.user.agency);

  if (settings.aiDraftingEnabled) {
    try {
      const recentMessages = await Message.find({ lead: lead._id, agency: req.user.agency })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean();

      const draft = await generateReplyDraft({
        lead,
        message,
        recentMessages: recentMessages.reverse(),
        settings,
      });

      message.aiDraftReply = draft;
      message.aiDraftGeneratedAt = new Date();

      if (settings.autoSend[channel]) {
        // Auto-send: create the outbound message immediately, no human approval
        await Message.create({
          agency: req.user.agency,
          lead: lead._id,
          channel,
          direction: "outbound",
          body: draft,
        });
        message.status = "auto_sent";
        message.repliedAt = new Date();

        await Activity.create({
          agency: req.user.agency,
          lead: lead._id,
          type: "ai_reply",
          content: `AI auto-replied on ${channel}: "${draft}"`,
          actorIsAI: true,
        });
      } else {
        message.status = "draft_ready";
      }

      await message.save();
    } catch (err) {
      // AI failure shouldn't block the inbound message from being recorded
      console.error("[LeadNest] AI draft generation failed:", err.message);
    }
  }

  lead.lastContactedAt = new Date();
  await lead.save();

  res.status(201).json({ success: true, message });
});

// ------------------------------------------------------------------
// @desc    Regenerate the AI draft for a pending message
// @route   POST /api/messages/:id/generate-draft
// @access  Private
// ------------------------------------------------------------------
exports.regenerateDraft = asyncHandler(async (req, res) => {
  const message = await Message.findOne({ _id: req.params.id, agency: req.user.agency }).populate("lead");
  if (!message) {
    res.status(404);
    throw new Error("Message not found.");
  }

  const settings = await getOrCreateSettings(req.user.agency);
  const recentMessages = await Message.find({ lead: message.lead._id, agency: req.user.agency })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  const draft = await generateReplyDraft({
    lead: message.lead,
    message,
    recentMessages: recentMessages.reverse(),
    settings,
  });

  message.aiDraftReply = draft;
  message.aiDraftGeneratedAt = new Date();
  message.status = "draft_ready";
  await message.save();

  res.status(200).json({ success: true, message });
});

// ------------------------------------------------------------------
// @desc    Send a reply (human-approved, whether AI-drafted or edited/written from scratch)
// @route   POST /api/messages/:id/reply
// @access  Private
// ------------------------------------------------------------------
exports.sendReply = asyncHandler(async (req, res) => {
  const { body } = req.body;
  if (!body) {
    res.status(400);
    throw new Error("Reply text is required.");
  }

  const inboundMessage = await Message.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!inboundMessage) {
    res.status(404);
    throw new Error("Message not found.");
  }

  const outbound = await Message.create({
    agency: req.user.agency,
    lead: inboundMessage.lead,
    channel: inboundMessage.channel,
    direction: "outbound",
    body,
  });

  inboundMessage.status = "replied";
  inboundMessage.repliedBy = req.user._id;
  inboundMessage.repliedAt = new Date();
  await inboundMessage.save();

  await Activity.create({
    agency: req.user.agency,
    lead: inboundMessage.lead,
    type: inboundMessage.channel,
    content: `Replied on ${inboundMessage.channel}: "${body}"`,
    actor: req.user._id,
  });

  res.status(201).json({ success: true, message: "Reply sent.", outbound });
});
