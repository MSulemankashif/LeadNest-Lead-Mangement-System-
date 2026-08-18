import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { TASK_TYPES } from "../utils/stages";

const toLocalInputValue = (date) => {
  const d = date ? new Date(date) : new Date(Date.now() + 60 * 60 * 1000);
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const AddTaskModal = ({ leadId, onClose, onCreated }) => {
  const [form, setForm] = useState({
    title: "", type: "call", notes: "", dueDate: toLocalInputValue(), leadId: leadId || "",
  });
  const [leads, setLeads] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!leadId) {
      api.get("/leads", { params: { limit: 100 } }).then(({ data }) => setLeads(data.leads)).catch(() => {});
    }
  }, [leadId]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post("/tasks", {
        ...form,
        lead: form.leadId || undefined,
        dueDate: new Date(form.dueDate).toISOString(),
      });
      toast.success("Task added.");
      onCreated(data.task);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">Add a follow-up</h2>
          <button onClick={onClose} className="text-stone hover:text-ink text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input required className="input-field" value={form.title} onChange={update("title")} placeholder="e.g. Call about viewing" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type</label>
              <select className="input-field" value={form.type} onChange={update("type")}>
                {TASK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Due</label>
              <input type="datetime-local" required className="input-field" value={form.dueDate} onChange={update("dueDate")} />
            </div>
          </div>
          {!leadId && (
            <div>
              <label className="label">Related lead (optional)</label>
              <select className="input-field" value={form.leadId} onChange={update("leadId")}>
                <option value="">None</option>
                {leads.map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="label">Notes (optional)</label>
            <textarea className="input-field min-h-[70px]" value={form.notes} onChange={update("notes")} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? "Adding…" : "Add task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTaskModal;
