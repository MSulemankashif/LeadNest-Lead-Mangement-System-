const express = require("express");
const {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  archiveProperty,
  linkLead,
  unlinkLead,
} = require("../controllers/propertyController");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", getProperties);
router.post("/", createProperty);
router.get("/:id", getProperty);
router.patch("/:id", updateProperty);
router.delete("/:id", archiveProperty);
router.post("/:id/link-lead", linkLead);
router.post("/:id/unlink-lead", unlinkLead);

module.exports = router;
