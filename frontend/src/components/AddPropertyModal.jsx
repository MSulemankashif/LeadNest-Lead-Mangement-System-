import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { PROPERTY_TYPES } from "../utils/stages";

const AddPropertyModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({
    title: "", type: "apartment", price: "", address: "", city: "Karachi",
    bedrooms: "", bathrooms: "", areaSqft: "", description: "", images: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        bedrooms: form.bedrooms ? Number(form.bedrooms) : undefined,
        bathrooms: form.bathrooms ? Number(form.bathrooms) : undefined,
        areaSqft: form.areaSqft ? Number(form.areaSqft) : undefined,
        images: form.images.split(",").map((s) => s.trim()).filter(Boolean),
      };
      const { data } = await api.post("/properties", payload);
      toast.success("Property added.");
      onCreated(data.property);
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
          <h2 className="text-lg font-semibold">Add a property</h2>
          <button onClick={onClose} className="text-stone hover:text-ink text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input required className="input-field" value={form.title} onChange={update("title")} placeholder="e.g. 3-bed apartment, DHA Phase 6" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type</label>
              <select className="input-field" value={form.type} onChange={update("type")}>
                {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Price (PKR)</label>
              <input required type="number" className="input-field" value={form.price} onChange={update("price")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Address</label>
              <input className="input-field" value={form.address} onChange={update("address")} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input-field" value={form.city} onChange={update("city")} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Bedrooms</label>
              <input type="number" className="input-field" value={form.bedrooms} onChange={update("bedrooms")} />
            </div>
            <div>
              <label className="label">Bathrooms</label>
              <input type="number" className="input-field" value={form.bathrooms} onChange={update("bathrooms")} />
            </div>
            <div>
              <label className="label">Area (sqft)</label>
              <input type="number" className="input-field" value={form.areaSqft} onChange={update("areaSqft")} />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input-field min-h-[80px]" value={form.description} onChange={update("description")} />
          </div>
          <div>
            <label className="label">Image URLs (comma separated, optional)</label>
            <input className="input-field" value={form.images} onChange={update("images")} placeholder="https://…, https://…" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? "Adding…" : "Add property"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPropertyModal;
