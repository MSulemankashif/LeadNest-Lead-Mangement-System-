const crypto = require("crypto");
const asyncHandler = require("express-async-handler");
const validator = require("validator");
const User = require("../models/User");
const Agency = require("../models/Agency");
const sendEmail = require("../utils/sendEmail");
const { sendTokenResponse } = require("../utils/generateToken");
const {
  verifyEmailTemplate,
  resetPasswordTemplate,
  welcomeAgentTemplate,
} = require("../utils/emailTemplates");

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME_MINUTES = 15;

const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// ------------------------------------------------------------------
// @desc    Register a new agency + owner account
// @route   POST /api/auth/register
// @access  Public
// ------------------------------------------------------------------
exports.register = asyncHandler(async (req, res) => {
  const { agencyName, name, email, password, phone, city } = req.body;

  if (!agencyName || !name || !email || !password) {
    res.status(400);
    throw new Error("Agency name, your name, email and password are required.");
  }

  if (!validator.isEmail(email)) {
    res.status(400);
    throw new Error("Enter a valid email address.");
  }

  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters.");
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409);
    throw new Error("An account with this email already exists.");
  }

  // Build a unique agency slug
  let baseSlug = slugify(agencyName) || "agency";
  let slug = baseSlug;
  let suffix = 1;
  while (await Agency.findOne({ slug })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const agency = await Agency.create({ name: agencyName, slug, city });

  const user = await User.create({
    agency: agency._id,
    name,
    email,
    phone,
    password,
    role: "owner",
  });

  const rawToken = user.createEmailVerifyToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${rawToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: "Verify your LeadNest account",
      html: verifyEmailTemplate({ name: user.name, verifyUrl }),
    });
  } catch (err) {
    console.error("[LeadNest] Failed to send verification email:", err.message);
  }

  sendTokenResponse(user, 201, res, "Account created. Check your email to verify your address.");
});

// ------------------------------------------------------------------
// @desc    Login
// @route   POST /api/auth/login
// @access  Public
// ------------------------------------------------------------------
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required.");
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +failedLoginAttempts +lockUntil"
  );

  if (!user) {
    res.status(401);
    throw new Error("Invalid email or password.");
  }

  if (user.isLocked()) {
    const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
    res.status(423);
    throw new Error(`Too many failed attempts. Try again in ${minutesLeft} minute(s).`);
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error("This account has been deactivated. Contact your agency admin.");
  }

  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockUntil = Date.now() + LOCK_TIME_MINUTES * 60 * 1000;
      user.failedLoginAttempts = 0;
    }
    await user.save({ validateBeforeSave: false });
    res.status(401);
    throw new Error("Invalid email or password.");
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  sendTokenResponse(user, 200, res, "Logged in successfully.");
});

// ------------------------------------------------------------------
// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
// ------------------------------------------------------------------
exports.logout = asyncHandler(async (req, res) => {
  res.cookie("token", "none", {
    expires: new Date(Date.now() + 5 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ success: true, message: "Logged out." });
});

// ------------------------------------------------------------------
// @desc    Get current logged-in user + agency
// @route   GET /api/auth/me
// @access  Private
// ------------------------------------------------------------------
exports.getMe = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.user.agency);
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
    agency,
  });
});

// ------------------------------------------------------------------
// @desc    Verify email address
// @route   GET /api/auth/verify-email/:token
// @access  Public
// ------------------------------------------------------------------
exports.verifyEmail = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    emailVerifyToken: hashedToken,
    emailVerifyExpires: { $gt: Date.now() },
  }).select("+emailVerifyToken +emailVerifyExpires");

  if (!user) {
    res.status(400);
    throw new Error("Verification link is invalid or has expired.");
  }

  user.isEmailVerified = true;
  user.emailVerifyToken = undefined;
  user.emailVerifyExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: "Email verified. You're all set." });
});

// ------------------------------------------------------------------
// @desc    Request password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
// ------------------------------------------------------------------
exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() });

  // Always return success to avoid leaking which emails are registered
  const genericMessage = "If that email is registered, a reset link has been sent.";

  if (!user) {
    return res.status(200).json({ success: true, message: genericMessage });
  }

  const rawToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.RESET_PASSWORD_URL}/${rawToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your LeadNest password",
      html: resetPasswordTemplate({ name: user.name, resetUrl }),
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    res.status(500);
    throw new Error("Could not send reset email. Try again shortly.");
  }

  res.status(200).json({ success: true, message: genericMessage });
});

// ------------------------------------------------------------------
// @desc    Reset password using token
// @route   PATCH /api/auth/reset-password/:token
// @access  Public
// ------------------------------------------------------------------
exports.resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;

  if (!password || password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters.");
  }

  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    res.status(400);
    throw new Error("Reset link is invalid or has expired.");
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  sendTokenResponse(user, 200, res, "Password updated. You're logged in.");
});

// ------------------------------------------------------------------
// @desc    Change password while logged in
// @route   PATCH /api/auth/update-password
// @access  Private
// ------------------------------------------------------------------
exports.updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select("+password");

  if (!(await user.comparePassword(currentPassword))) {
    res.status(401);
    throw new Error("Current password is incorrect.");
  }

  if (!newPassword || newPassword.length < 8) {
    res.status(400);
    throw new Error("New password must be at least 8 characters.");
  }

  user.password = newPassword;
  await user.save();

  sendTokenResponse(user, 200, res, "Password changed successfully.");
});

// ------------------------------------------------------------------
// @desc    Update own profile (name, phone, avatar)
// @route   PATCH /api/auth/update-profile
// @access  Private
// ------------------------------------------------------------------
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone", "avatarUrl"];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, message: "Profile updated.", user: user.toSafeObject() });
});

// ------------------------------------------------------------------
// @desc    Owner/Admin invites a new agent to the agency
// @route   POST /api/auth/invite-agent
// @access  Private (owner, admin)
// ------------------------------------------------------------------
exports.inviteAgent = asyncHandler(async (req, res) => {
  const { name, email, phone, role } = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error("Name and email are required.");
  }

  if (role === "owner") {
    res.status(400);
    throw new Error("Cannot assign the owner role to an invited teammate.");
  }

  const agency = await Agency.findById(req.user.agency);
  const currentAgentCount = await User.countDocuments({ agency: agency._id });
  if (currentAgentCount >= agency.limits.maxAgents) {
    res.status(403);
    throw new Error(
      `Your ${agency.plan} plan allows up to ${agency.limits.maxAgents} team members. Upgrade to add more.`
    );
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409);
    throw new Error("A user with this email already exists.");
  }

  const tempPassword = crypto.randomBytes(6).toString("hex");

  const agent = await User.create({
    agency: agency._id,
    name,
    email,
    phone,
    role: role === "admin" ? "admin" : "agent",
    password: tempPassword,
    isEmailVerified: true, // invited users trust the inviting admin
  });

  try {
    await sendEmail({
      to: agent.email,
      subject: `You've been added to ${agency.name} on LeadNest`,
      html: welcomeAgentTemplate({
        name: agent.name,
        agencyName: agency.name,
        loginUrl: `${process.env.CLIENT_URL}/login`,
        tempPassword,
      }),
    });
  } catch (err) {
    console.error("[LeadNest] Failed to send agent invite email:", err.message);
  }

  res.status(201).json({
    success: true,
    message: `${agent.name} was added to your agency.`,
    user: agent.toSafeObject(),
  });
});
