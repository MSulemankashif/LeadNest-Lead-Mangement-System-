import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { PROPERTY_STATUSES, PROPERTY_STATUS_STYLES, formatPKR, STAGE_LABELS, STAGE_STYLES } from "../../utils/stages";

const PropertyDetail = () => {
  const { id } = useParams();
  const [property, setProperty] = useState(null);
  const [interestedLeads, setInterestedLeads] = useState([]);
  const [allLeads, setAllLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [linking, setLinking] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const { data } = await api.get(`/properties/${id}`);
      setProperty(data.property);
      setInterestedLeads(data.interestedLeads);
    } catch (err) {
      toast.error(err.message);
      navigate("/dashboard/properties");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchData();
    api.get("/leads", { params: { limit: 100 } }).then(({ data }) => setAllLeads(data.leads)).catch(() => {});
  }, [fetchData]);

  const changeStatus = async (status) => {
    try {
      await api.patch(`/properties/${id}`, { status });
      toast.success("Status updated.");
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const linkLead = async () => {
    if (!selectedLeadId) return;
    setLinking(true);
    try {
      await api.post(`/properties/${id}/link-lead`, { leadId: selectedLeadId });
      toast.success("Lead linked.");
      setSelectedLeadId("");
      fetchData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLinking(false);
    }
  };

  const unlinkLead = async (leadId) => {
    try {
      await api.post(`/properties/${id}/unlink-lead`, { leadId });
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <div className="p-8 text-stone">Loading property…</div>;
  if (!property) return null;

  const availableLeads = allLeads.filter((l) => !interestedLeads.some((il) => il._id === l._id));

  return (
    <div>
      <div className="px-8 py-6 border-b border-line bg-white/60">
        <Link to="/dashboard/properties" className="text-sm text-stone hover:text-clay">&larr; Back to properties</Link>
        <div className="flex items-center justify-between mt-2">
          <div>
            <h1 className="text-2xl font-semibold">{property.title}</h1>
            <p className="text-stone text-sm mt-1">{property.address} {property.city && `· ${property.city}`}</p>
          </div>
          <p className="text-clay font-semibold text-xl">{formatPKR(property.price)}</p>
        </div>
      </div>

      <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {property.images?.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {property.images.map((img, i) => (
                <img key={i} src={img} alt="" className="w-full h-32 object-cover rounded-lg" />
              ))}
            </div>
          )}

          <div className="card p-6">
            <h2 className="font-semibold mb-4">Status</h2>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => changeStatus(s)}
                  className={`text-xs px-3 py-1.5 rounded-full border capitalize transition-colors ${
                    s === property.status ? `${PROPERTY_STATUS_STYLES[s]} font-medium` : "border-line text-stone hover:border-clay"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-2">Details</h2>
            <p className="text-sm text-stone">{property.description || "No description added."}</p>
            <div className="flex gap-6 mt-4 text-sm">
              {property.bedrooms !== undefined && <span>{property.bedrooms} bed</span>}
              {property.bathrooms !== undefined && <span>{property.bathrooms} bath</span>}
              {property.areaSqft && <span>{property.areaSqft} sqft</span>}
              <span className="capitalize">{property.type}</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Interested leads</h2>
            {interestedLeads.length === 0 ? (
              <p className="text-sm text-stone mb-4">No leads linked yet.</p>
            ) : (
              <ul className="space-y-2 mb-4">
                {interestedLeads.map((l) => (
                  <li key={l._id} className="flex items-center justify-between">
                    <div>
                      <Link to={`/dashboard/leads/${l._id}`} className="text-sm font-medium hover:text-clay">{l.name}</Link>
                      <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full border ${STAGE_STYLES[l.stage]}`}>
                        {STAGE_LABELS[l.stage]}
                      </span>
                    </div>
                    <button onClick={() => unlinkLead(l._id)} className="text-xs text-brick hover:underline">Unlink</button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <select className="input-field text-sm py-1.5 flex-1" value={selectedLeadId} onChange={(e) => setSelectedLeadId(e.target.value)}>
                <option value="">Link a lead…</option>
                {availableLeads.map((l) => (
                  <option key={l._id} value={l._id}>{l.name}</option>
                ))}
              </select>
              <button onClick={linkLead} className="btn-ghost text-sm px-3" disabled={linking || !selectedLeadId}>
                Link
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetail;
