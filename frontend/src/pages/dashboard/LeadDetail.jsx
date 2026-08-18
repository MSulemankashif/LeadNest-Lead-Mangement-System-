import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import AddTaskModal from "../../components/AddTaskModal";
import { STAGES, STAGE_LABELS, STAGE_STYLES, CHANNEL_LABELS, TASK_TYPE_ICONS, formatPKR } from "../../utils/stages";

const activityIcon = (type) => {
  const map = {
    note: "📝", ai_note: "🤖", call: "📞", email: "✉️",
    whatsapp: "💬", sms: "💬", ai_reply: "🤖", status_change: "🔀", assignment: "👤",
  };
  return map[type] || "•";
};

const LeadDetail = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [changingStage, setChangingStage] = useState(false);
  const [simChannel, setSimChannel] = useState("whatsapp");
  const [simBody, setSimBody] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [campaigns, setCampaigns] = useState([]);
  const [enrolling, setEnrolling] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [linkingProperty, setLinkingProperty] = useState(false);
  const [portalCopied, setPortalCopied] = useState(false);
  const navigate = useNavigate();

  const fetchLead = useCallback(async () => {
    try {
      const { data } = await api.get(`/leads/${id}`);
      setData(data);
    } catch (err) {
      toast.error(err.message);
      navigate("/dashboard/leads");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  useEffect(() => {
    api.get("/campaigns").then(({ data }) => {
      setCampaigns(data.campaigns.filter((c) => c.isActive));
    }).catch(() => {});
    api.get("/properties", { params: { status: "available" } }).then(({ data }) => {
      setProperties(data.properties);
    }).catch(() => {});
  }, []);

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get("/tasks", { params: { leadId: id, completed: "false" } });
      setTasks(data.tasks);
    } catch {
      // non-critical, ignore
    }
  }, [id]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleStageChange = async (stage) => {
    setChangingStage(true);
    try {
      await api.patch(`/leads/${id}/stage`, { stage });
      toast.success("Stage updated.");
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChangingStage(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    setAddingNote(true);
    try {
      await api.post(`/leads/${id}/notes`, { content: note });
      setNote("");
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingNote(false);
    }
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    if (!simBody.trim()) return;
    setSimulating(true);
    try {
      await api.post("/messages/inbound", { leadId: id, channel: simChannel, body: simBody });
      toast.success("Message received — check the Inbox for the AI's draft reply.");
      setSimBody("");
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSimulating(false);
    }
  };

  const handleEnroll = async (campaignId) => {
    if (!lead.email) {
      toast.error("Add an email address to this lead first.");
      return;
    }
    setEnrolling(true);
    try {
      await api.post(`/campaigns/${campaignId}/enroll`, { leadId: id });
      toast.success("Enrolled in campaign.");
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEnrolling(false);
    }
  };

  const handleSimulateReply = async () => {
    try {
      await api.post("/campaigns/simulate-reply", { leadId: id });
      toast.success("Reply recorded — active campaigns for this lead stopped.");
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleTaskComplete = async (taskId) => {
    try {
      await api.patch(`/tasks/${taskId}/complete`);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const linkProperty = async () => {
    if (!selectedPropertyId) return;
    setLinkingProperty(true);
    try {
      await api.post(`/properties/${selectedPropertyId}/link-lead`, { leadId: id });
      toast.success("Property linked.");
      setSelectedPropertyId("");
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLinkingProperty(false);
    }
  };

  const unlinkProperty = async (propertyId) => {
    try {
      await api.post(`/properties/${propertyId}/unlink-lead`, { leadId: id });
      fetchLead();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const copyPortalLink = () => {
    const url = `${window.location.origin}/portal/${data.lead.portalToken}`;
    navigator.clipboard.writeText(url);
    setPortalCopied(true);
    setTimeout(() => setPortalCopied(false), 2000);
  };

  if (loading) {
    return <div className="p-8 text-stone">Loading lead…</div>;
  }
  if (!data) return null;

  const { lead, activities } = data;

  return (
    <div>
      <div className="px-8 py-6 border-b border-line bg-white/60">
        <Link to="/dashboard/leads" className="text-sm text-stone hover:text-clay">&larr; Back to leads</Link>
        <div className="flex items-center justify-between mt-2">
          <div>
            <h1 className="text-2xl font-semibold">{lead.name}</h1>
            <p className="text-stone text-sm mt-1">
              {lead.phone} {lead.email && `· ${lead.email}`} {lead.city && `· ${lead.city}`}
            </p>
          </div>
          <span className={`text-xs px-3 py-1.5 rounded-full border ${STAGE_STYLES[lead.stage]}`}>
            {STAGE_LABELS[lead.stage]}
          </span>
        </div>
      </div>

      <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Move stage</h2>
            <div className="flex flex-wrap gap-2">
              {STAGES.map((stage) => (
                <button
                  key={stage}
                  disabled={changingStage || stage === lead.stage}
                  onClick={() => handleStageChange(stage)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    stage === lead.stage
                      ? `${STAGE_STYLES[stage]} font-medium`
                      : "border-line text-stone hover:border-clay hover:text-clay"
                  } disabled:cursor-default`}
                >
                  {STAGE_LABELS[stage]}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-4">Add a note</h2>
            <form onSubmit={handleAddNote} className="flex gap-3">
              <input
                className="input-field flex-1"
                placeholder="Logged a call, shared listing details…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button type="submit" className="btn-primary shrink-0" disabled={addingNote}>
                {addingNote ? "Adding…" : "Add"}
              </button>
            </form>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Follow-ups</h2>
              <button onClick={() => setShowTaskModal(true)} className="text-xs text-clay hover:underline">
                + Add
              </button>
            </div>
            {tasks.length === 0 ? (
              <p className="text-sm text-stone">No open follow-ups for this lead.</p>
            ) : (
              <ul className="space-y-2">
                {tasks.map((t) => {
                  const overdue = new Date(t.dueDate) < new Date();
                  return (
                    <li key={t._id} className="flex items-center gap-3">
                      <input type="checkbox" checked={false} onChange={() => toggleTaskComplete(t._id)} />
                      <span className="shrink-0">{TASK_TYPE_ICONS[t.type]}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm truncate">{t.title}</p>
                        <p className="text-xs text-stone">{new Date(t.dueDate).toLocaleString()}</p>
                      </div>
                      {overdue && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brick/10 text-brick border border-brick/30 shrink-0">
                          Overdue
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-4">Activity timeline</h2>
            {activities.length === 0 ? (
              <p className="text-sm text-stone">No activity yet.</p>
            ) : (
              <ul className="space-y-4">
                {activities.map((a) => (
                  <li key={a._id} className="flex gap-3">
                    <span className="text-lg shrink-0">{activityIcon(a.type)}</span>
                    <div className="min-w-0">
                      <p className="text-sm text-ink">{a.content}</p>
                      <p className="text-xs text-stone mt-0.5">
                        {a.actorIsAI ? "AI Assistant" : a.actor?.name || "System"} ·{" "}
                        {new Date(a.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-semibold mb-1">Client portal</h2>
            <p className="text-xs text-stone mb-3">
              A read-only link you can share with {lead.name.split(" ")[0]} showing the properties you've picked for them — no login needed.
            </p>
            <button onClick={copyPortalLink} className="btn-ghost w-full text-sm">
              {portalCopied ? "Copied!" : "Copy portal link"}
            </button>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-4">Interested properties</h2>
            {(lead.interestedProperties || []).length === 0 ? (
              <p className="text-sm text-stone mb-4">No properties linked yet.</p>
            ) : (
              <ul className="space-y-2 mb-4">
                {lead.interestedProperties.map((p) => (
                  <li key={p._id} className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{p.title}</p>
                      <p className="text-xs text-clay">{formatPKR(p.price)}</p>
                    </div>
                    <button onClick={() => unlinkProperty(p._id)} className="text-xs text-brick hover:underline shrink-0">
                      Unlink
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <select className="input-field text-sm py-1.5 flex-1" value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)}>
                <option value="">Link a property…</option>
                {properties
                  .filter((p) => !(lead.interestedProperties || []).some((ip) => ip._id === p._id))
                  .map((p) => (
                    <option key={p._id} value={p._id}>{p.title}</option>
                  ))}
              </select>
              <button onClick={linkProperty} className="btn-ghost text-sm px-3" disabled={linkingProperty || !selectedPropertyId}>
                Link
              </button>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-1">Email campaigns</h2>
            <p className="text-xs text-stone mb-4">Enroll this lead into a drip sequence, or simulate their reply to test that active sequences stop correctly.</p>
            {campaigns.length === 0 ? (
              <p className="text-sm text-stone">No active campaigns yet — create one under Email Campaigns.</p>
            ) : (
              <div className="space-y-2 mb-4">
                {campaigns.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => handleEnroll(c._id)}
                    disabled={enrolling}
                    className="w-full text-left text-sm px-3 py-2 rounded-lg border border-line hover:border-clay hover:text-clay transition-colors"
                  >
                    + Enroll in "{c.name}"
                  </button>
                ))}
              </div>
            )}
            <button onClick={handleSimulateReply} className="btn-ghost w-full text-xs">
              Simulate lead replying to an email
            </button>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-1">Simulate a message</h2>
            <p className="text-xs text-stone mb-4">
              Testing tool — stands in for a real WhatsApp/SMS/email webhook. Sends an inbound message from this lead and lets the AI agent draft a reply in the Inbox.
            </p>
            <form onSubmit={handleSimulate} className="space-y-3">
              <select className="input-field" value={simChannel} onChange={(e) => setSimChannel(e.target.value)}>
                {Object.entries(CHANNEL_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
              <textarea
                className="input-field min-h-[70px] resize-none"
                placeholder="e.g. Is this apartment still available?"
                value={simBody}
                onChange={(e) => setSimBody(e.target.value)}
              />
              <button type="submit" className="btn-ghost w-full" disabled={simulating}>
                {simulating ? "Sending…" : "Send test message"}
              </button>
            </form>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-4">Details</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-stone text-xs">Property interest</dt>
                <dd className="mt-0.5">{lead.propertyInterest || "—"}</dd>
              </div>
              <div>
                <dt className="text-stone text-xs">Budget</dt>
                <dd className="mt-0.5">
                  {lead.budgetMin || lead.budgetMax
                    ? `PKR ${lead.budgetMin?.toLocaleString() || "?"} – ${lead.budgetMax?.toLocaleString() || "?"}`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-stone text-xs">Source</dt>
                <dd className="mt-0.5 capitalize">{lead.source?.replace("_", " ")}</dd>
              </div>
              <div>
                <dt className="text-stone text-xs">Assigned to</dt>
                <dd className="mt-0.5">{lead.assignedTo?.name || "Unassigned"}</dd>
              </div>
              <div>
                <dt className="text-stone text-xs">Last contacted</dt>
                <dd className="mt-0.5">
                  {lead.lastContactedAt ? new Date(lead.lastContactedAt).toLocaleString() : "Never"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {showTaskModal && (
        <AddTaskModal
          leadId={id}
          onClose={() => setShowTaskModal(false)}
          onCreated={() => {
            setShowTaskModal(false);
            fetchTasks();
          }}
        />
      )}
    </div>
  );
};

export default LeadDetail;
