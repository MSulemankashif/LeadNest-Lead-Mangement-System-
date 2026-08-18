const express = require("express");
const rateLimit = require("express-rate-limit");
const { chat } = require("../controllers/aiController");
const { protect } = require("../middleware/auth");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many AI requests — wait a moment and try again." },
});

router.use(protect);
router.post("/chat", aiLimiter, chat);

module.exports = router;
