const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  register,
  login,
  logout,
  getMe,
  verifyEmail,
  forgotPassword,
  resetPassword,
  updatePassword,
  updateProfile,
  inviteAgent,
} = require("../controllers/authController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

// Throttle brute-force attempts on sensitive endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/verify-email/:token", verifyEmail);
router.post("/forgot-password", authLimiter, forgotPassword);
router.patch("/reset-password/:token", authLimiter, resetPassword);

router.get("/me", protect, getMe);
router.patch("/update-password", protect, updatePassword);
router.patch("/update-profile", protect, updateProfile);
router.post("/invite-agent", protect, restrictTo("owner", "admin"), inviteAgent);

module.exports = router;
