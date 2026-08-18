import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import TemplateModal from "../../components/TemplateModal";
import CampaignModal from "../../components/CampaignModal";
import api from "../../api/axios";
import { STAGE_LABELS } from "../../utils/stages";

const CampaignsTab = ({ templates }) => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/campaigns");
      setCampaigns(data.campaigns);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const toggleActive = async (campaign) => {
    try {
      await api.patch(`/campaigns/${campaign._id}`, { isActive: !campaign.isActive });
      fetchCampaigns();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-end mb-5">
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ New campaign</button>
      </div>

      {loading ? (
        <p className="text-stone">Loading campaigns…</p>
      ) : campaigns.length === 0 ? (
        <div className="card p-12 text-center text-stone">
          No campaigns yet. Create one to start nurturing leads automatically by email.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.map((c) => (
            <div key={c._id} className="card p-5">
              <div className="flex items-start justify-between mb-2">
                <div className="cursor-pointer" onClick={() => navigate(`/dashboard/email/${c._id}`)}>
                  <p className="font-medium hover:text-clay">{c.name}</p>
                  {c.description && <p className="text-xs text-stone mt-0.5">{c.description}</p>}
                </div>
                <button
                  onClick={() => toggleActive(c)}
                  className={`text-xs px-2 py-1 rounded-full border shrink-0 ${
                    c.isActive ? "bg-moss/10 text-moss border-moss/30" : "bg-stone/10 text-stone border-stone/20"
                  }`}
                >
                  {c.isActive ? "Active" : "Paused"}
                </button>
              </div>
              <p className="text-xs text-stone mb-3">
                {c.steps.length} step{c.steps.length > 1 ? "s" : ""} ·{" "}
                {c.triggerStage === "manual" ? "Manual enrollment" : `Auto-enrolls on "${STAGE_LABELS[c.triggerStage]}"`}
              </p>
              <div className="flex gap-4 text-sm">
                <span><strong>{c.stats.active}</strong> <span className="text-stone">active</span></span>
                <span><strong>{c.stats.completed}</strong> <span className="text-stone">completed</span></span>
              </div>
              <button
                onClick={() => navigate(`/dashboard/email/${c._id}`)}
                className="text-xs text-clay hover:underline mt-3"
              >
                View details →
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <CampaignModal
          templates={templates}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            fetchCampaigns();
          }}
        />
      )}
    </div>
  );
};

const TemplatesTab = ({ templates, mergeFields, onChanged }) => {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const archive = async (id) => {
    if (!confirm("Archive this template?")) return;
    try {
      await api.delete(`/templates/${id}`);
      toast.success("Template archived.");
      onChanged();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-end mb-5">
        <button className="btn-primary" onClick={() => { setEditing(null); setShowModal(true); }}>
          + New template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="card p-12 text-center text-stone">
          No templates yet. Templates are the building blocks of your email campaigns.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((t) => (
            <div key={t._id} className="card p-5">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-medium">{t.name}</p>
                  <span className="text-xs text-stone capitalize">{t.category.replace("_", " ")}</span>
                </div>
              </div>
              <p className="text-sm text-ink/80 mb-1 truncate">{t.subject}</p>
              <p className="text-xs text-stone line-clamp-2 whitespace-pre-wrap">{t.body}</p>
              <div className="flex gap-3 mt-3">
                <button
                  onClick={() => { setEditing(t); setShowModal(true); }}
                  className="text-xs text-clay hover:underline"
                >
                  Edit
                </button>
                <button onClick={() => archive(t._id)} className="text-xs text-brick hover:underline">
                  Archive
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <TemplateModal
          template={editing}
          mergeFields={mergeFields}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            onChanged();
          }}
        />
      )}
    </div>
  );
};

const EmailCampaigns = () => {
  const [tab, setTab] = useState("campaigns");
  const [templates, setTemplates] = useState([]);
  const [mergeFields, setMergeFields] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = useCallback(async () => {
    try {
      const { data } = await api.get("/templates");
      setTemplates(data.templates);
      setMergeFields(data.mergeFields);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return (
    <div>
      <PageHeader title="Email Campaigns" subtitle="Automated drip sequences that nurture leads for you." />

      <div className="px-8 pt-4 flex gap-1 border-b border-line">
        {[
          { id: "campaigns", label: "Campaigns" },
          { id: "templates", label: "Templates" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? "border-clay text-clay" : "border-transparent text-stone hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="p-8 text-stone">Loading…</p>
      ) : tab === "campaigns" ? (
        <CampaignsTab templates={templates} />
      ) : (
        <TemplatesTab templates={templates} mergeFields={mergeFields} onChanged={fetchTemplates} />
      )}
    </div>
  );
};

export default EmailCampaigns;
