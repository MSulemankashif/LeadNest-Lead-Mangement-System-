import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";

const SOURCES = ["website", "facebook", "instagram", "olx", "zameen", "referral", "walk_in", "whatsapp", "call", "other"];

const AddLeadModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({
    name: "", phone: "", email: "", source: "other",
    propertyInterest: "", city: "Karachi", budgetMin: "", budgetMax: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        budgetMin: form.budgetMin ? Number(form.budgetMin) : undefined,
        budgetMax: form.budgetMax ? Number(form.budgetMax) : undefined,
      };
      const { data } = await api.post("/leads", payload);
      toast.success("Lead added.");
      onCreated(data.lead);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">Add a lead</h2>
          <button onClick={onClose} className="text-stone hover:text-ink text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input required className="input-field" value={form.name} onChange={update("name")} placeholder="Full name" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Phone</label>
              <input className="input-field" value={form.phone} onChange={update("phone")} placeholder="03xx-xxxxxxx" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input-field" value={form.email} onChange={update("email")} placeholder="optional" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Source</label>
              <select className="input-field" value={form.source} onChange={update("source")}>
                {SOURCES.map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">City</label>
              <input className="input-field" value={form.city} onChange={update("city")} />
            </div>
          </div>
          <div>
            <label className="label">Property interest</label>
            <input className="input-field" value={form.propertyInterest} onChange={update("propertyInterest")} placeholder="e.g. 3-bed apartment, DHA Phase 6" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Budget min (PKR)</label>
              <input type="number" className="input-field" value={form.budgetMin} onChange={update("budgetMin")} />
            </div>
            <div>
              <label className="label">Budget max (PKR)</label>
              <input type="number" className="input-field" value={form.budgetMax} onChange={update("budgetMax")} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? "Adding…" : "Add lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLeadModal;
