const asyncHandler = require("express-async-handler");
const { runAssistantAgent } = require("../services/aiService");
const Agency = require("../models/Agency");

// ------------------------------------------------------------------
// @desc    Chat with the LeadNest AI personal assistant
// @route   POST /api/ai/chat
// @body    { messages: [{ role: 'user'|'assistant', content: string }] }
// @access  Private
// ------------------------------------------------------------------
exports.chat = asyncHandler(async (req, res) => {
  const { messages } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400);
    throw new Error("messages array is required.");
  }
  if (messages.length > 30) {
    res.status(400);
    throw new Error("Conversation too long — start a new chat.");
  }

  const agency = await Agency.findById(req.user.agency);

  try {
    const { reply, toolLog } = await runAssistantAgent({
      history: messages.map((m) => ({ role: m.role, content: m.content })),
      agencyId: req.user.agency,
      actorUserId: req.user._id,
      agencyName: agency?.name || "your agency",
      userName: req.user.name,
    });

    res.status(200).json({ success: true, reply, toolLog });
  } catch (err) {
    if (err.code === "AI_NOT_CONFIGURED") {
      res.status(503);
      throw err;
    }
    throw err;
  }
});
