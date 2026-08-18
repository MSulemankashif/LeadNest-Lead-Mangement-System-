import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import AddPropertyModal from "../../components/AddPropertyModal";
import api from "../../api/axios";
import { PROPERTY_STATUSES, PROPERTY_STATUS_STYLES, formatPKR } from "../../utils/stages";

const Properties = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get("/properties", { params });
      setProperties(data.properties);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchProperties, 300);
    return () => clearTimeout(timer);
  }, [fetchProperties]);

  return (
    <div>
      <PageHeader
        title="Properties"
        subtitle="Your listings, ready to link to interested leads."
        action={<button className="btn-primary" onClick={() => setShowModal(true)}>+ Add property</button>}
      />

      <div className="p-8">
        <div className="flex items-center gap-3 mb-5">
          <input
            className="input-field max-w-xs"
            placeholder="Search title, address…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {PROPERTY_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? "" : s)}
              className={`text-xs px-3 py-1.5 rounded-full border capitalize ${
                statusFilter === s ? "bg-ink text-white border-ink" : "border-line text-stone hover:border-clay"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-stone">Loading properties…</p>
        ) : properties.length === 0 ? (
          <div className="card p-12 text-center text-stone">No properties yet. Add your first listing.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {properties.map((p) => (
              <div
                key={p._id}
                onClick={() => navigate(`/dashboard/properties/${p._id}`)}
                className="card overflow-hidden cursor-pointer hover:shadow-soft transition-shadow"
              >
                <div className="h-36 bg-parchment flex items-center justify-center">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-stone text-sm">No photo</span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-1">
                    <p className="font-medium text-sm">{p.title}</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border capitalize shrink-0 ${PROPERTY_STATUS_STYLES[p.status]}`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="text-clay font-semibold text-sm">{formatPKR(p.price)}</p>
                  <p className="text-xs text-stone mt-1">
                    {p.city} {p.bedrooms ? `· ${p.bedrooms} bed` : ""} {p.areaSqft ? `· ${p.areaSqft} sqft` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <AddPropertyModal
          onClose={() => setShowModal(false)}
          onCreated={(property) => {
            setShowModal(false);
            navigate(`/dashboard/properties/${property._id}`);
          }}
        />
      )}
    </div>
  );
};

export default Properties;
