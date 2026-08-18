/**
 * Validates required environment variables at startup so misconfiguration
 * fails loudly and immediately, rather than causing confusing errors later
 * (e.g. a missing JWT_SECRET silently signing tokens with "undefined").
 */
const REQUIRED = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];

const RECOMMENDED = [
  { key: "SMTP_HOST", feature: "transactional & campaign emails" },
  { key: "ANTHROPIC_API_KEY", feature: "AI assistant & auto-reply drafting" },
];

const validateEnv = () => {
  const missing = REQUIRED.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error("\n[LeadNest] Missing required environment variables:");
    missing.forEach((key) => console.error(`  - ${key}`));
    console.error("\nCopy backend/.env.example to backend/.env and fill these in before starting.\n");
    process.exit(1);
  }

  if (process.env.NODE_ENV === "production" && process.env.JWT_SECRET.length < 32) {
    console.error("[LeadNest] JWT_SECRET is too short for production — use at least 32 random characters.");
    process.exit(1);
  }

  RECOMMENDED.forEach(({ key, feature }) => {
    if (!process.env[key]) {
      console.warn(`[LeadNest] ${key} not set — ${feature} will be disabled until it's configured.`);
    }
  });
};

module.exports = validateEnv;
