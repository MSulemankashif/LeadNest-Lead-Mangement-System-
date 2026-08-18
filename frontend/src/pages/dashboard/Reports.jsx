import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import PageHeader from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import { STAGE_LABELS } from "../../utils/stages";

const FUNNEL_COLORS = ["#1B2A2F", "#4B6157", "#C9622A", "#A13D2B", "#4B6157"];

const StatCard = ({ label, value, sub }) => (
  <div className="card p-5">
    <p className="text-xs text-stone">{label}</p>
    <p className="text-2xl font-semibold mt-1">{value}</p>
    {sub && <p className="text-xs text-stone mt-1">{sub}</p>}
  </div>
);

const Reports = () => {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [overview, setOverview] = useState(null);
  const [funnel, setFunnel] = useState(null);
  const [agents, setAgents] = useState(null);
  const [campaignSummary, setCampaignSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const canSeeAgents = user?.role === "owner" || user?.role === "admin";

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const calls = [
        api.get("/reports/overview", { params: { days } }),
        api.get("/reports/funnel"),
        api.get("/reports/campaigns"),
      ];
      if (canSeeAgents) calls.push(api.get("/reports/agents", { params: { days } }));

      const results = await Promise.all(calls);
      setOverview(results[0].data);
      setFunnel(results[1].data.funnel);
      setCampaignSummary(results[2].data.summary);
      if (canSeeAgents) setAgents(results[3].data.agents);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [days, canSeeAgents]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  if (loading || !overview) {
    return (
      <div>
        <PageHeader title="Reports" subtitle="How your pipeline is performing." />
        <div className="p-8 text-stone">Loading reports…</div>
      </div>
    );
  }

  const { kpis, bySource } = overview;

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="How your pipeline is performing."
        action={
          <select className="input-field w-40" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 12 months</option>
          </select>
        }
      />

      <div className="p-8 space-y-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total leads" value={kpis.totalLeads} sub={`+${kpis.newInPeriod} in period`} />
          <StatCard label="Won in period" value={kpis.wonInPeriod} />
          <StatCard label="Conversion rate" value={`${kpis.conversionRate}%`} sub="of closed leads" />
          <StatCard
            label="Avg. days to close"
            value={kpis.avgDaysToClose ?? "—"}
            sub={kpis.overdueTasks > 0 ? `${kpis.overdueTasks} overdue tasks` : "No overdue tasks"}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Conversion funnel</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={funnel.map((f) => ({ ...f, label: STAGE_LABELS[f.stage] }))} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD3" horizontal={false} />
                <XAxis type="number" stroke="#8A8478" fontSize={12} />
                <YAxis type="category" dataKey="label" stroke="#8A8478" fontSize={12} width={90} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E4DFD3", fontSize: 13 }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {funnel.map((_, i) => (
                    <Cell key={i} fill={FUNNEL_COLORS[i % FUNNEL_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-stone mt-2">Leads currently at or past each stage.</p>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-4">Leads by source</h2>
            {bySource.length === 0 ? (
              <p className="text-sm text-stone">No leads yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={bySource} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD3" vertical={false} />
                  <XAxis dataKey="source" stroke="#8A8478" fontSize={11} interval={0} angle={-20} textAnchor="end" height={50} />
                  <YAxis stroke="#8A8478" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E4DFD3", fontSize: 13 }} />
                  <Bar dataKey="count" fill="#C9622A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Email campaign performance</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatCard label="Emails sent" value={campaignSummary.sent} />
            <StatCard label="Opened" value={campaignSummary.opened} sub={`${campaignSummary.openRate}% open rate`} />
            <StatCard label="Clicked" value={campaignSummary.clicked} sub={`${campaignSummary.clickRate}% click rate`} />
            <StatCard label="Replied" value={campaignSummary.replied} sub={`${campaignSummary.replyRate}% reply rate`} />
          </div>
        </div>

        {canSeeAgents && agents && (
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Agent performance</h2>
            {agents.length === 0 ? (
              <p className="text-sm text-stone">No team members yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-stone text-left">
                  <tr>
                    <th className="py-2 font-medium">Agent</th>
                    <th className="py-2 font-medium">Assigned leads</th>
                    <th className="py-2 font-medium">Won</th>
                    <th className="py-2 font-medium">Lost</th>
                    <th className="py-2 font-medium">Conversion</th>
                    <th className="py-2 font-medium">Tasks done</th>
                    <th className="py-2 font-medium">Tasks open</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((a) => (
                    <tr key={a.agentId} className="border-t border-line">
                      <td className="py-2">
                        <span className="font-medium">{a.name}</span>
                        <span className="text-xs text-stone capitalize ml-1">({a.role})</span>
                      </td>
                      <td className="py-2 text-stone">{a.assignedLeads}</td>
                      <td className="py-2 text-moss">{a.won}</td>
                      <td className="py-2 text-brick">{a.lost}</td>
                      <td className="py-2 text-stone">{a.conversionRate}%</td>
                      <td className="py-2 text-stone">{a.tasksCompleted}</td>
                      <td className="py-2 text-stone">{a.tasksOpen}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
