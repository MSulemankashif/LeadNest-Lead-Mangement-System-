const express = require("express");
const {
  getOverview,
  getAgentPerformance,
  getFunnel,
  getCampaignsSummary,
} = require("../controllers/reportController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/overview", getOverview);
router.get("/agents", restrictTo("owner", "admin"), getAgentPerformance);
router.get("/funnel", getFunnel);
router.get("/campaigns", getCampaignsSummary);

module.exports = router;
