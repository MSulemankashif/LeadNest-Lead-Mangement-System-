const express = require("express");
const { getSettings, updateSettings } = require("../controllers/automationController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/settings", getSettings);
router.patch("/settings", restrictTo("owner", "admin"), updateSettings);

module.exports = router;
