const asyncHandler = require("express-async-handler");
const EmailLog = require("../models/EmailLog");
const { stopEnrollmentsOnReply } = require("../services/campaignService");

// 1x1 transparent GIF, served for the open-tracking pixel
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7",
  "base64"
);

// ------------------------------------------------------------------
// @desc    Open tracking pixel — no auth, hit directly by email clients
// @route   GET /track/open/:trackingId
// @access  Public
// ------------------------------------------------------------------
exports.trackOpen = asyncHandler(async (req, res) => {
  const log = await EmailLog.findOne({ trackingId: req.params.trackingId });
  if (log) {
    log.openCount += 1;
    if (!log.openedAt) {
      log.openedAt = new Date();
      if (log.status === "sent") log.status = "opened";
    }
    await log.save();
  }
  res.set("Content-Type", "image/gif");
  res.send(TRANSPARENT_GIF);
});

// ------------------------------------------------------------------
// @desc    Click tracking redirect — no auth
// @route   GET /track/click/:trackingId?url=<destination>
// @access  Public
// ------------------------------------------------------------------
exports.trackClick = asyncHandler(async (req, res) => {
  const log = await EmailLog.findOne({ trackingId: req.params.trackingId });
  if (log) {
    log.clickCount += 1;
    if (!log.clickedAt) {
      log.clickedAt = new Date();
      log.status = "clicked";
    }
    await log.save();
  }

  const destination = req.query.url;
  if (destination && /^https?:\/\//.test(destination)) {
    return res.redirect(destination);
  }
  res.status(200).send("OK");
});

// ------------------------------------------------------------------
// @desc    Simulate a lead replying to a campaign email (stands in for a real
//          inbound-email webhook, e.g. SendGrid Inbound Parse) — stops
//          active enrollments configured to stop on reply.
// @route   POST /api/campaigns/simulate-reply
// @access  Private
// ------------------------------------------------------------------
exports.simulateReply = asyncHandler(async (req, res) => {
  const { leadId } = req.body;
  if (!leadId) {
    res.status(400);
    throw new Error("leadId is required.");
  }

  await stopEnrollmentsOnReply({ leadId, agencyId: req.user.agency });

  await EmailLog.updateMany(
    { lead: leadId, agency: req.user.agency, repliedAt: null },
    { repliedAt: new Date(), status: "replied" }
  );

  res.status(200).json({ success: true, message: "Reply recorded — active sequences for this lead were stopped." });
});
