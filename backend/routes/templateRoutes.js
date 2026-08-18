const express = require("express");
const {
  getTemplates,
  createTemplate,
  updateTemplate,
  archiveTemplate,
} = require("../controllers/templateController");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", getTemplates);
router.post("/", createTemplate);
router.patch("/:id", updateTemplate);
router.delete("/:id", archiveTemplate);

module.exports = router;
