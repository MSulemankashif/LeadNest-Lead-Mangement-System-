import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { STAGES, STAGE_LABELS } from "../utils/stages";

const CampaignModal = ({ templates, onClose, onSaved }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerStage, setTriggerStage] = useState("manual");
  const [stopOnReply, setStopOnReply] = useState(true);
  const [steps, setSteps] = useState([{ delayDays: 0, template: templates[0]?._id || "" }]);
  const [submitting, setSubmitting] = useState(false);

  const addStep = () => setSteps((s) => [...s, { delayDays: 2, template: templates[0]?._id || "" }]);
  const removeStep = (i) => setSteps((s) => s.filter((_, idx) => idx !== i));
  const updateStep = (i, field, value) =>
    setSteps((s) => s.map((step, idx) => (idx === i ? { ...step, [field]: value } : step)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (steps.some((s) => !s.template)) {
      toast.error("Every step needs a template selected.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post("/campaigns", { name, description, triggerStage, stopOnReply, steps });
      toast.success("Campaign created.");
      onSaved(data.campaign);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (templates.length === 0) {
    return (
      <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="card w-full max-w-md p-6 text-center" onClick={(e) => e.stopPropagation()}>
          <p className="text-stone mb-4">You need at least one email template before building a campaign.</p>
          <button onClick={onClose} className="btn-ghost">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="card w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">New email campaign</h2>
          <button onClick={onClose} className="text-stone hover:text-ink text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Campaign name</label>
            <input required className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New lead nurture" />
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <input className="input-field" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Auto-enroll trigger</label>
              <select className="input-field" value={triggerStage} onChange={(e) => setTriggerStage(e.target.value)}>
                <option value="manual">Manual only — no auto-enroll</option>
                {STAGES.map((s) => (
                  <option key={s} value={s}>When lead enters "{STAGE_LABELS[s]}"</option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={stopOnReply} onChange={(e) => setStopOnReply(e.target.checked)} />
                Stop sequence if lead replies
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Steps</label>
              <button type="button" onClick={addStep} className="text-xs text-clay hover:underline">+ Add step</button>
            </div>
            <div className="space-y-3">
              {steps.map((step, i) => (
                <div key={i} className="flex items-center gap-3 bg-parchment rounded-lg p-3">
                  <span className="text-xs text-stone shrink-0 w-16">Step {i + 1}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs text-stone">Wait</span>
                    <input
                      type="number"
                      min="0"
                      className="input-field w-16 px-2 py-1 text-sm"
                      value={step.delayDays}
                      onChange={(e) => updateStep(i, "delayDays", e.target.value)}
                    />
                    <span className="text-xs text-stone">days, then send</span>
                  </div>
                  <select
                    className="input-field flex-1 py-1.5 text-sm"
                    value={step.template}
                    onChange={(e) => updateStep(i, "template", e.target.value)}
                  >
                    {templates.map((t) => (
                      <option key={t._id} value={t._id}>{t.name}</option>
                    ))}
                  </select>
                  {steps.length > 1 && (
                    <button type="button" onClick={() => removeStep(i)} className="text-stone hover:text-brick shrink-0">
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? "Creating…" : "Create campaign"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CampaignModal;
