import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";

const CATEGORIES = ["welcome", "follow_up", "listing_share", "reminder", "closing", "other"];

const TemplateModal = ({ template, mergeFields, onClose, onSaved }) => {
  const [form, setForm] = useState({
    name: template?.name || "",
    subject: template?.subject || "",
    body: template?.body || "",
    category: template?.category || "other",
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const insertToken = (token) => {
    setForm((f) => ({ ...f, body: f.body + token }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (template) {
        const { data } = await api.patch(`/templates/${template._id}`, form);
        toast.success("Template updated.");
        onSaved(data.template);
      } else {
        const { data } = await api.post("/templates", form);
        toast.success("Template created.");
        onSaved(data.template);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="card w-full max-w-xl p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">{template ? "Edit template" : "New template"}</h2>
          <button onClick={onClose} className="text-stone hover:text-ink text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Name</label>
              <input required className="input-field" value={form.name} onChange={update("name")} placeholder="e.g. Welcome email" />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input-field" value={form.category} onChange={update("category")}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.replace("_", " ")}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Subject line</label>
            <input required className="input-field" value={form.subject} onChange={update("subject")} placeholder="e.g. Thanks for your interest, {{leadFirstName}}" />
          </div>

          <div>
            <label className="label">Body</label>
            <textarea
              required
              className="input-field min-h-[160px]"
              value={form.body}
              onChange={update("body")}
              placeholder={"Hi {{leadFirstName}},\n\nThanks for reaching out about {{propertyInterest}}..."}
            />
          </div>

          <div>
            <p className="text-xs text-stone mb-2">Insert a merge field:</p>
            <div className="flex flex-wrap gap-2">
              {(mergeFields || []).map((mf) => (
                <button
                  key={mf.token}
                  type="button"
                  onClick={() => insertToken(mf.token)}
                  className="text-xs px-2 py-1 rounded-md border border-line text-stone hover:border-clay hover:text-clay"
                  title={mf.label}
                >
                  {mf.token}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? "Saving…" : template ? "Save changes" : "Create template"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TemplateModal;
