const asyncHandler = require("express-async-handler");
const Lead = require("../models/Lead");
const Agency = require("../models/Agency");
const User = require("../models/User");

// ------------------------------------------------------------------
// @desc    Get a lead's public client portal data by their unique token.
//          No authentication — this is the link shared directly with the client.
// @route   GET /api/portal/:token
// @access  Public
// ------------------------------------------------------------------
exports.getPortal = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ portalToken: req.params.token, isArchived: false })
    .populate("interestedProperties")
    .populate("assignedTo", "name phone email");

  if (!lead) {
    res.status(404);
    throw new Error("This link is invalid or has expired.");
  }

  const agency = await Agency.findById(lead.agency).select("name city logoUrl");

  res.status(200).json({
    success: true,
    agency,
    lead: {
      name: lead.name,
      propertyInterest: lead.propertyInterest,
      stage: lead.stage,
    },
    agent: lead.assignedTo,
    properties: (lead.interestedProperties || []).filter((p) => !p.isArchived),
  });
});
