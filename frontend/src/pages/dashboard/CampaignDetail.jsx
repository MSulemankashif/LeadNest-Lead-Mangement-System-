import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { STAGE_LABELS } from "../../utils/stages";

const enrollmentStatusStyles = {
  active: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-moss/10 text-moss border-moss/30",
  stopped_reply: "bg-purple-50 text-purple-700 border-purple-200",
  stopped_manual: "bg-stone/10 text-stone border-stone/20",
  stopped_stage_change: "bg-stone/10 text-stone border-stone/20",
};

const CampaignDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const { data } = await api.get(`/campaigns/${id}`);
      setData(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stopEnrollment = async (enrollmentId) => {
    try {
      await api.patch(`/campaigns/enrollments/${enrollmentId}/stop`);
      toast.success("Enrollment stopped.");
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <div className="p-8 text-stone">Loading campaign…</div>;
  if (!data) return null;

  const { campaign, enrollments, logs, stats } = data;

  return (
    <div>
      <div className="px-8 py-6 border-b border-line bg-white/60">
        <Link to="/dashboard/email" className="text-sm text-stone hover:text-clay">&larr; Back to campaigns</Link>
        <h1 className="text-2xl font-semibold mt-2">{campaign.name}</h1>
        {campaign.description && <p className="text-stone text-sm mt-1">{campaign.description}</p>}
      </div>

      <div className="p-8 space-y-8">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {[
            ["Enrolled", stats.totalEnrolled],
            ["Active", stats.active],
            ["Completed", stats.completed],
            ["Stopped (reply)", stats.stoppedOnReply],
            ["Emails sent", stats.emailsSent],
            ["Opened", stats.opened],
          ].map(([label, value]) => (
            <div key={label} className="card p-4">
              <p className="text-xs text-stone">{label}</p>
              <p className="text-xl font-semibold mt-1">{value}</p>
            </div>
          ))}
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Sequence</h2>
          <div className="space-y-2">
            {campaign.steps.map((step, i) => (
              <div key={i} className="flex items-center gap-4 text-sm">
                <span className="w-24 text-stone shrink-0">
                  {i === 0 ? "Immediately" : `+${step.delayDays} day${step.delayDays > 1 ? "s" : ""}`}
                </span>
                <span className="font-medium">{step.template?.name || "Deleted template"}</span>
                <span className="text-stone text-xs truncate">{step.template?.subject}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-stone mt-4">
            Trigger: {campaign.triggerStage === "manual" ? "Manual enrollment only" : `Auto-enrolls when a lead enters "${STAGE_LABELS[campaign.triggerStage]}"`}
          </p>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Enrolled leads</h2>
          {enrollments.length === 0 ? (
            <p className="text-sm text-stone">No leads enrolled yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-stone text-left">
                <tr>
                  <th className="py-2 font-medium">Lead</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Step</th>
                  <th className="py-2 font-medium">Next send</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((e) => (
                  <tr key={e._id} className="border-t border-line">
                    <td className="py-2">
                      <Link to={`/dashboard/leads/${e.lead?._id}`} className="hover:text-clay">
                        {e.lead?.name || "Deleted lead"}
                      </Link>
                    </td>
                    <td className="py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${enrollmentStatusStyles[e.status]}`}>
                        {e.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-2 text-stone">{e.currentStepIndex + 1} / {campaign.steps.length}</td>
                    <td className="py-2 text-stone">
                      {e.status === "active" ? new Date(e.nextSendAt).toLocaleString() : "—"}
                    </td>
                    <td className="py-2">
                      {e.status === "active" && (
                        <button onClick={() => stopEnrollment(e._id)} className="text-xs text-brick hover:underline">
                          Stop
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Email log</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-stone">No emails sent yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-stone text-left">
                <tr>
                  <th className="py-2 font-medium">Subject</th>
                  <th className="py-2 font-medium">Sent</th>
                  <th className="py-2 font-medium">Opened</th>
                  <th className="py-2 font-medium">Clicked</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id} className="border-t border-line">
                    <td className="py-2 truncate max-w-xs">{l.subject}</td>
                    <td className="py-2 text-stone">{new Date(l.sentAt).toLocaleString()}</td>
                    <td className="py-2">{l.openedAt ? "✓" : "—"}</td>
                    <td className="py-2">{l.clickedAt ? "✓" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default CampaignDetail;
