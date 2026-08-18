require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const validateEnv = require("./config/validateEnv");
const connectDB = require("./config/db");
const { startScheduler } = require("./services/scheduler");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");

validateEnv();
connectDB();

const app = express();

// Required when running behind a reverse proxy / load balancer (Render, Railway,
// Nginx, etc.) so req.secure and rate-limit IP detection work correctly.
app.set("trust proxy", 1);

// ---- Security & parsing middleware ----
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

// ---- Health check ----
app.get("/api/health", (req, res) => {
  res.json({ success: true, service: "LeadNest API", status: "healthy", time: new Date() });
});

// ---- Routes: Milestone 1 (Auth) — live ----
app.use("/api/auth", authRoutes);

// ---- Routes: Milestone 2 (Leads + AI Agent) — live ----
app.use("/api/leads", require("./routes/leadRoutes"));
app.use("/api/messages", require("./routes/messageRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));
app.use("/api/automation", require("./routes/automationRoutes"));

// ---- Routes: Milestone 3 (Email Campaigns) — live ----
app.use("/api/templates", require("./routes/templateRoutes"));
app.use("/api/campaigns", require("./routes/campaignRoutes"));
// Public tracking pixel/click endpoints — deliberately outside /api and outside auth
app.use("/track", require("./routes/trackingRoutes"));

// ---- Routes: Milestone 4 (Properties, Calendar, Client Portal) — live ----
app.use("/api/properties", require("./routes/propertyRoutes"));
app.use("/api/tasks", require("./routes/taskRoutes"));
// Public client portal — no auth, shared directly with clients via a unique link
app.use("/api/portal", require("./routes/portalRoutes"));

// ---- Routes: Milestone 5 (Reports) — live ----
app.use("/api/reports", require("./routes/reportRoutes"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`[LeadNest] API running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  startScheduler();
});

// ---- Graceful shutdown ----
// Ensures in-flight requests finish and the DB connection closes cleanly
// when the host platform sends a stop signal (deploys, restarts, scale-downs).
const shutdown = (signal) => {
  console.log(`\n[LeadNest] ${signal} received — shutting down gracefully.`);
  server.close(() => {
    console.log("[LeadNest] HTTP server closed.");
    process.exit(0);
  });
  // Force-exit if shutdown hangs (e.g. a stuck DB call)
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (err) => {
  console.error("[LeadNest] Unhandled promise rejection:", err);
});
