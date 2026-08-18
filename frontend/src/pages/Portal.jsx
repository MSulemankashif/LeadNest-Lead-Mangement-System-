import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { formatPKR } from "../utils/stages";

const Portal = () => {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/portal/${token}`)
      .then(({ data }) => setData(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-clay border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center px-4">
        <div className="card p-8 text-center max-w-sm">
          <h1 className="text-lg font-semibold mb-2">Link not found</h1>
          <p className="text-sm text-stone">{error}</p>
        </div>
      </div>
    );
  }

  const { agency, lead, agent, properties } = data;

  return (
    <div className="min-h-screen bg-sand">
      <div className="bg-ink text-sand px-6 py-8">
        <div className="max-w-3xl mx-auto">
          <span className="font-display text-lg font-semibold">{agency?.name || "LeadNest"}</span>
          <h1 className="font-display text-2xl mt-2">Hi {lead.name.split(" ")[0]}, here's what we picked for you</h1>
          {lead.propertyInterest && (
            <p className="text-sand/60 text-sm mt-1">Based on your interest in {lead.propertyInterest}</p>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10">
        {properties.length === 0 ? (
          <div className="card p-10 text-center text-stone">
            Your agent hasn't shared any properties here yet — check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {properties.map((p) => (
              <div key={p._id} className="card overflow-hidden">
                <div className="h-40 bg-parchment flex items-center justify-center">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-stone text-sm">No photo</span>
                  )}
                </div>
                <div className="p-4">
                  <p className="font-medium">{p.title}</p>
                  <p className="text-clay font-semibold mt-1">{formatPKR(p.price)}</p>
                  <p className="text-xs text-stone mt-1">
                    {p.city} {p.bedrooms ? `· ${p.bedrooms} bed` : ""} {p.areaSqft ? `· ${p.areaSqft} sqft` : ""}
                  </p>
                  {p.description && <p className="text-xs text-stone mt-2 line-clamp-3">{p.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {agent && (
          <div className="card p-5 mt-8 flex items-center justify-between">
            <div>
              <p className="text-xs text-stone">Your agent</p>
              <p className="font-medium">{agent.name}</p>
            </div>
            <div className="text-sm text-stone text-right">
              {agent.phone && <p>{agent.phone}</p>}
              {agent.email && <p>{agent.email}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Portal;
