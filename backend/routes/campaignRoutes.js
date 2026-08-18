const express = require("express");
const {
  getCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  enrollLeadInCampaign,
  stopEnrollment,
  deleteCampaign,
} = require("../controllers/campaignController");
const { simulateReply } = require("../controllers/emailTrackingController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", getCampaigns);
router.post("/", restrictTo("owner", "admin"), createCampaign);
router.post("/simulate-reply", simulateReply);
router.get("/:id", getCampaign);
router.patch("/:id", restrictTo("owner", "admin"), updateCampaign);
router.delete("/:id", restrictTo("owner", "admin"), deleteCampaign);
router.post("/:id/enroll", enrollLeadInCampaign);
router.patch("/enrollments/:enrollmentId/stop", stopEnrollment);

module.exports = router;
