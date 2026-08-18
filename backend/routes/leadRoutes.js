const express = require("express");
const {
  getLeads,
  getPipelineSummary,
  getLead,
  createLead,
  updateLead,
  updateStage,
  assignLead,
  addNote,
  archiveLead,
} = require("../controllers/leadController");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/pipeline-summary", getPipelineSummary);
router.get("/", getLeads);
router.post("/", createLead);
router.get("/:id", getLead);
router.patch("/:id", updateLead);
router.patch("/:id/stage", updateStage);
router.patch("/:id/assign", restrictTo("owner", "admin"), assignLead);
router.post("/:id/notes", addNote);
router.delete("/:id", restrictTo("owner", "admin"), archiveLead);

module.exports = router;
