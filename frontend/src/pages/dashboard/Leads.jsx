import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import AddLeadModal from "../../components/AddLeadModal";
import api from "../../api/axios";
import { STAGES, STAGE_LABELS, STAGE_STYLES } from "../../utils/stages";

const Leads = () => {
  const [leads, setLeads] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const navigate = useNavigate();

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (stageFilter) params.stage = stageFilter;
      const [leadsRes, summaryRes] = await Promise.all([
        api.get("/leads", { params }),
        api.get("/leads/pipeline-summary"),
      ]);
      setLeads(leadsRes.data.leads);
      setSummary(summaryRes.data.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, stageFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchLeads, 300);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="Every inquiry, tracked from first contact to closed deal."
        action={
          <button className="btn-primary" onClick={() => setShowAddModal(true)}>
            + Add lead
          </button>
        }
      />

      <div className="p-8">
        {/* Pipeline summary strip */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
          {STAGES.map((stage) => (
            <button
              key={stage}
              onClick={() => setStageFilter(stageFilter === stage ? "" : stage)}
              className={`card p-3 text-left transition-shadow hover:shadow-soft ${
                stageFilter === stage ? "ring-2 ring-clay" : ""
              }`}
            >
              <p className="text-xs text-stone truncate">{STAGE_LABELS[stage]}</p>
              <p className="text-xl font-semibold mt-1">{summary[stage] ?? "—"}</p>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 mb-4">
          <input
            className="input-field max-w-xs"
            placeholder="Search name, phone, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {stageFilter && (
            <button onClick={() => setStageFilter("")} className="text-sm text-clay hover:underline">
              Clear stage filter
            </button>
          )}
        </div>

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-parchment text-stone text-left">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Stage</th>
                <th className="px-5 py-3 font-medium">Interest</th>
                <th className="px-5 py-3 font-medium">City</th>
                <th className="px-5 py-3 font-medium">Assigned</th>
                <th className="px-5 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-stone">Loading leads…</td></tr>
              ) : leads.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-stone">No leads yet. Add your first one.</td></tr>
              ) : (
                leads.map((lead) => (
                  <tr
                    key={lead._id}
                    onClick={() => navigate(`/dashboard/leads/${lead._id}`)}
                    className="border-t border-line hover:bg-parchment/60 cursor-pointer"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{lead.name}</p>
                      <p className="text-xs text-stone">{lead.phone}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full border ${STAGE_STYLES[lead.stage]}`}>
                        {STAGE_LABELS[lead.stage]}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-stone">{lead.propertyInterest || "—"}</td>
                    <td className="px-5 py-3 text-stone">{lead.city || "—"}</td>
                    <td className="px-5 py-3 text-stone">{lead.assignedTo?.name || "Unassigned"}</td>
                    <td className="px-5 py-3 text-stone">{new Date(lead.updatedAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <AddLeadModal
          onClose={() => setShowAddModal(false)}
          onCreated={(lead) => {
            setShowAddModal(false);
            navigate(`/dashboard/leads/${lead._id}`);
          }}
        />
      )}
    </div>
  );
};

export default Leads;
