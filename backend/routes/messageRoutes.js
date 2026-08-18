const express = require("express");
const {
  getMessages,
  receiveInboundMessage,
  regenerateDraft,
  sendReply,
} = require("../controllers/messageController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/", getMessages);
router.post("/inbound", receiveInboundMessage);
router.post("/:id/generate-draft", regenerateDraft);
router.post("/:id/reply", sendReply);

module.exports = router;
