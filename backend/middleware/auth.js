const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

// Verifies JWT (from Bearer header or httpOnly cookie), attaches req.user
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authenticated. Please log in.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error("Session invalid or expired. Please log in again.");
  }

  const currentUser = await User.findById(decoded.id);
  if (!currentUser || !currentUser.isActive) {
    res.status(401);
    throw new Error("This account no longer exists or is deactivated.");
  }

  if (currentUser.changedPasswordAfter(decoded.iat)) {
    res.status(401);
    throw new Error("Password was changed recently. Please log in again.");
  }

  req.user = currentUser;
  next();
});

// Restricts route to specific roles, e.g. restrictTo('owner', 'admin')
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      res.status(403);
      throw new Error("You do not have permission to perform this action.");
    }
    next();
  };
};

module.exports = { protect, restrictTo };
