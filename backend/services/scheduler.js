const cron = require("node-cron");
const { processDueEnrollments } = require("./campaignService");

/**
 * Starts the background job that sends due campaign steps.
 * Runs every 5 minutes. In production, this could instead be a serverless
 * cron trigger hitting a protected endpoint — same processDueEnrollments() call.
 */
const startScheduler = () => {
  cron.schedule("*/5 * * * *", async () => {
    try {
      const result = await processDueEnrollments();
      if (result.processed > 0) {
        console.log(
          `[LeadNest] Campaign scheduler: ${result.sent} sent, ${result.failed} failed (${result.processed} due)`
        );
      }
    } catch (err) {
      console.error("[LeadNest] Campaign scheduler tick failed:", err.message);
    }
  });

  console.log("[LeadNest] Campaign scheduler started (every 5 minutes).");
};

module.exports = { startScheduler };
