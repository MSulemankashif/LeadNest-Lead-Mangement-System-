const asyncHandler = require("express-async-handler");
const Lead = require("../models/Lead");
const Task = require("../models/Task");
const User = require("../models/User");
const EmailLog = require("../models/EmailLog");
const Activity = require("../models/Activity");

const DAY_MS = 24 * 60 * 60 * 1000;

// ------------------------------------------------------------------
// @desc    High-level dashboard KPIs
// @route   GET /api/reports/overview?days=30
// @access  Private
// ------------------------------------------------------------------
exports.getOverview = asyncHandler(async (req, res) => {
  const days = Math.min(Number(req.query.days) || 30, 365);
  const since = new Date(Date.now() - days * DAY_MS);
  const agencyId = req.user.agency;

  const baseFilter = { agency: agencyId, isArchived: false };

  const [totalLeads, newInPeriod, wonInPeriod, lostInPeriod, byStage, bySource] = await Promise.all([
    Lead.countDocuments(baseFilter),
    Lead.countDocuments({ ...baseFilter, createdAt: { $gte: since } }),
    Lead.countDocuments({ ...baseFilter, stage: "closed_won", updatedAt: { $gte: since } }),
    Lead.countDocuments({ ...baseFilter, stage: "closed_lost", updatedAt: { $gte: since } }),
    Lead.aggregate([{ $match: baseFilter }, { $group: { _id: "$stage", count: { $sum: 1 } } }]),
    Lead.aggregate([{ $match: baseFilter }, { $group: { _id: "$source", count: { $sum: 1 } } }]),
  ]);

  const closedInPeriod = wonInPeriod + lostInPeriod;
  const conversionRate = closedInPeriod > 0 ? Math.round((wonInPeriod / closedInPeriod) * 100) : 0;

  // Average days from creation to closed_won, for leads won in the period
  const wonLeads = await Lead.find({ ...baseFilter, stage: "closed_won", updatedAt: { $gte: since } })
    .select("createdAt updatedAt")
    .lean();
  const avgDaysToClose =
    wonLeads.length > 0
      ? Math.round(
          wonLeads.reduce((sum, l) => sum + (l.updatedAt - l.createdAt) / DAY_MS, 0) / wonLeads.length
        )
      : null;

  const overdueTasks = await Task.countDocuments({
    agency: agencyId,
    completed: false,
    dueDate: { $lt: new Date() },
  });

  res.status(200).json({
    success: true,
    periodDays: days,
    kpis: {
      totalLeads,
      newInPeriod,
      wonInPeriod,
      lostInPeriod,
      conversionRate,
      avgDaysToClose,
      overdueTasks,
    },
    byStage: byStage.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
    bySource: bySource.map((s) => ({ source: s._id, count: s.count })).sort((a, b) => b.count - a.count),
  });
});

// ------------------------------------------------------------------
// @desc    Per-agent performance breakdown
// @route   GET /api/reports/agents?days=30
// @access  Private (owner, admin)
// ------------------------------------------------------------------
exports.getAgentPerformance = asyncHandler(async (req, res) => {
  const days = Math.min(Number(req.query.days) || 30, 365);
  const since = new Date(Date.now() - days * DAY_MS);
  const agencyId = req.user.agency;

  const agents = await User.find({ agency: agencyId, isActive: true }).select("name role");

  const performance = await Promise.all(
    agents.map(async (agent) => {
      const [assigned, won, lost, tasksCompleted, tasksOpen] = await Promise.all([
        Lead.countDocuments({ agency: agencyId, assignedTo: agent._id, isArchived: false }),
        Lead.countDocuments({
          agency: agencyId,
          assignedTo: agent._id,
          stage: "closed_won",
          updatedAt: { $gte: since },
        }),
        Lead.countDocuments({
          agency: agencyId,
          assignedTo: agent._id,
          stage: "closed_lost",
          updatedAt: { $gte: since },
        }),
        Task.countDocuments({ agency: agencyId, assignedTo: agent._id, completed: true, completedAt: { $gte: since } }),
        Task.countDocuments({ agency: agencyId, assignedTo: agent._id, completed: false }),
      ]);

      const closed = won + lost;
      return {
        agentId: agent._id,
        name: agent.name,
        role: agent.role,
        assignedLeads: assigned,
        won,
        lost,
        conversionRate: closed > 0 ? Math.round((won / closed) * 100) : 0,
        tasksCompleted,
        tasksOpen,
      };
    })
  );

  performance.sort((a, b) => b.won - a.won);

  res.status(200).json({ success: true, periodDays: days, agents: performance });
});

// ------------------------------------------------------------------
// @desc    Conversion funnel with stage-to-stage drop-off
// @route   GET /api/reports/funnel
// @access  Private
// ------------------------------------------------------------------
exports.getFunnel = asyncHandler(async (req, res) => {
  const agencyId = req.user.agency;
  const order = ["new", "contacted", "touring", "offer", "closed_won"];

  const counts = await Lead.aggregate([
    { $match: { agency: agencyId, isArchived: false } },
    { $group: { _id: "$stage", count: { $sum: 1 } } },
  ]);
  const countMap = counts.reduce((acc, c) => ({ ...acc, [c._id]: c.count }), {});

  // Funnel counts leads currently AT or PAST each stage (cumulative), since
  // stage is a single current value rather than a full history per lead.
  const stageWeight = { new: 0, contacted: 1, touring: 2, offer: 3, closed_won: 4, closed_lost: 4 };
  const allLeads = await Lead.find({ agency: agencyId, isArchived: false }).select("stage").lean();

  const funnel = order.map((stage) => ({
    stage,
    count: allLeads.filter((l) => stageWeight[l.stage] >= stageWeight[stage]).length,
  }));

  res.status(200).json({ success: true, funnel, currentCounts: countMap });
});

// ------------------------------------------------------------------
// @desc    Email campaign performance summary across all campaigns
// @route   GET /api/reports/campaigns
// @access  Private
// ------------------------------------------------------------------
exports.getCampaignsSummary = asyncHandler(async (req, res) => {
  const agencyId = req.user.agency;

  const logs = await EmailLog.find({ agency: agencyId }).select("status openedAt clickedAt repliedAt").lean();

  const sent = logs.length;
  const opened = logs.filter((l) => l.openedAt).length;
  const clicked = logs.filter((l) => l.clickedAt).length;
  const replied = logs.filter((l) => l.repliedAt).length;

  res.status(200).json({
    success: true,
    summary: {
      sent,
      opened,
      clicked,
      replied,
      openRate: sent > 0 ? Math.round((opened / sent) * 100) : 0,
      clickRate: sent > 0 ? Math.round((clicked / sent) * 100) : 0,
      replyRate: sent > 0 ? Math.round((replied / sent) * 100) : 0,
    },
  });
});
