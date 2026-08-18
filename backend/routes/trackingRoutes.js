const express = require("express");
const { trackOpen, trackClick } = require("../controllers/emailTrackingController");

const router = express.Router();

router.get("/open/:trackingId", trackOpen);
router.get("/click/:trackingId", trackClick);

module.exports = router;
