import { useState } from "react";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";

const Team = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "agent" });
  const [submitting, setSubmitting] = useState(false);
  const [invited, setInvited] = useState([]);

  const canInvite = user?.role === "owner" || user?.role === "admin";

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/invite-agent", form);
      toast.success(data.message);
      setInvited((prev) => [data.user, ...prev]);
      setForm({ name: "", email: "", phone: "", role: "agent" });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!canInvite) {
    return (
      <div>
        <PageHeader title="Team" subtitle="Manage who has access to your workspace." />
        <div className="p-8">
          <div className="card p-8 text-center text-stone">
            Only agency owners and admins can invite teammates. Ask your agency owner for access.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Team" subtitle="Invite agents and admins to your LeadNest workspace." />

      <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card p-6">
          <h2 className="font-semibold mb-4">Invite a teammate</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full name</label>
              <input required className="input-field" value={form.name} onChange={update("name")} placeholder="e.g. Ayesha Khan" />
            </div>
            <div>
              <label className="label">Email</label>
              <input required type="email" className="input-field" value={form.email} onChange={update("email")} placeholder="ayesha@youragency.com" />
            </div>
            <div>
              <label className="label">Phone (optional)</label>
              <input className="input-field" value={form.phone} onChange={update("phone")} placeholder="03xx-xxxxxxx" />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input-field" value={form.role} onChange={update("role")}>
                <option value="agent">Agent — works assigned leads</option>
                <option value="admin">Admin — manages leads & team</option>
              </select>
            </div>
            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? "Sending invite…" : "Send invite"}
            </button>
            <p className="text-xs text-stone">
              We'll email them a temporary password and a link to log in.
            </p>
          </form>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Invited this session</h2>
          {invited.length === 0 ? (
            <p className="text-sm text-stone">
              Teammates you invite will show up here. A full team directory with lead assignment lands in Phase 2.
            </p>
          ) : (
            <ul className="space-y-3">
              {invited.map((member) => (
                <li key={member.id} className="flex items-center justify-between border-b border-line pb-3 last:border-0">
                  <div>
                    <p className="font-medium text-sm">{member.name}</p>
                    <p className="text-xs text-stone">{member.email}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-parchment border border-line capitalize">
                    {member.role}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default Team;
