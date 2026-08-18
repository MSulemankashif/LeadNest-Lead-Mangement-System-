import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import api from "../../api/axios";
import { CHANNEL_LABELS } from "../../utils/stages";

const statusStyles = {
  pending: "bg-stone/10 text-stone border-stone/20",
  draft_ready: "bg-clay/10 text-clay border-clay/30",
  replied: "bg-moss/10 text-moss border-moss/30",
  auto_sent: "bg-purple-50 text-purple-700 border-purple-200",
};

const MessageCard = ({ message, onReplied }) => {
  const [replyText, setReplyText] = useState(message.aiDraftReply || "");
  const [sending, setSending] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const send = async () => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await api.post(`/messages/${message._id}/reply`, { body: replyText });
      toast.success("Reply sent.");
      onReplied();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  const regenerate = async () => {
    setRegenerating(true);
    try {
      const { data } = await api.post(`/messages/${message._id}/generate-draft`);
      setReplyText(data.message.aiDraftReply);
      toast.success("New draft generated.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRegenerating(false);
    }
  };

  const isOpen = message.status === "pending" || message.status === "draft_ready";

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-medium text-ink">{message.lead?.name || "Unknown lead"}</p>
          <p className="text-xs text-stone">
            {CHANNEL_LABELS[message.channel]} · {new Date(message.createdAt).toLocaleString()}
          </p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full border capitalize ${statusStyles[message.status]}`}>
          {message.status.replace("_", " ")}
        </span>
      </div>

      <div className="bg-parchment rounded-lg p-3 text-sm mb-3">{message.body}</div>

      {isOpen && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone">
              {message.aiDraftReply ? "🤖 AI-drafted reply — review and send" : "No AI draft yet"}
            </span>
            <button onClick={regenerate} className="text-xs text-clay hover:underline" disabled={regenerating}>
              {regenerating ? "Regenerating…" : "Regenerate draft"}
            </button>
          </div>
          <textarea
            className="input-field min-h-[80px] resize-none"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply…"
          />
          <button onClick={send} className="btn-primary w-full" disabled={sending || !replyText.trim()}>
            {sending ? "Sending…" : "Send reply"}
          </button>
        </div>
      )}

      {!isOpen && message.status === "auto_sent" && (
        <p className="text-xs text-purple-700">✓ AI auto-sent this reply based on your automation settings.</p>
      )}
      {!isOpen && message.status === "replied" && (
        <p className="text-xs text-moss">✓ Replied</p>
      )}
    </div>
  );
};

const AutomationTab = () => {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    const { data } = await api.get("/automation/settings");
    setSettings(data.settings);
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch("/automation/settings", settings);
      toast.success("Automation settings saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <div className="p-8 text-stone">Loading settings…</div>;

  return (
    <div className="p-8 max-w-2xl space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold">AI drafting</h2>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={settings.aiDraftingEnabled}
              onChange={(e) => setSettings((s) => ({ ...s, aiDraftingEnabled: e.target.checked }))}
            />
            <div className="w-10 h-6 bg-line rounded-full peer peer-checked:bg-clay transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-4" />
          </label>
        </div>
        <p className="text-sm text-stone">When on, the AI drafts a reply the moment a lead messages you.</p>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-1">Auto-send</h2>
        <p className="text-sm text-stone mb-4">
          If enabled per channel, the AI's draft is sent immediately with no review. Off by default — safest to review first.
        </p>
        <div className="space-y-3">
          {["whatsapp", "sms", "email"].map((ch) => (
            <div key={ch} className="flex items-center justify-between">
              <span className="text-sm">{CHANNEL_LABELS[ch]}</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={settings.autoSend[ch]}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, autoSend: { ...s.autoSend, [ch]: e.target.checked } }))
                  }
                />
                <div className="w-10 h-6 bg-line rounded-full peer peer-checked:bg-clay transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-4" />
              </label>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <h2 className="font-semibold">Voice & instructions</h2>
        <div>
          <label className="label">Tone</label>
          <select
            className="input-field"
            value={settings.tone}
            onChange={(e) => setSettings((s) => ({ ...s, tone: e.target.value }))}
          >
            <option value="friendly">Friendly</option>
            <option value="professional">Professional</option>
            <option value="concise">Concise</option>
          </select>
        </div>
        <div>
          <label className="label">Business name</label>
          <input
            className="input-field"
            value={settings.businessName}
            onChange={(e) => setSettings((s) => ({ ...s, businessName: e.target.value }))}
            placeholder="e.g. Al-Habib Estates"
          />
        </div>
        <div>
          <label className="label">Signature</label>
          <input
            className="input-field"
            value={settings.signature}
            onChange={(e) => setSettings((s) => ({ ...s, signature: e.target.value }))}
            placeholder="e.g. — Team Al-Habib Estates"
          />
        </div>
        <div>
          <label className="label">Custom instructions for the AI</label>
          <textarea
            className="input-field min-h-[80px]"
            value={settings.customInstructions}
            onChange={(e) => setSettings((s) => ({ ...s, customInstructions: e.target.value }))}
            placeholder="e.g. Never quote exact prices, always offer a call-back time."
          />
        </div>
        <button onClick={save} className="btn-primary" disabled={saving}>
          {saving ? "Saving…" : "Save automation settings"}
        </button>
      </div>
    </div>
  );
};

const Inbox = () => {
  const [tab, setTab] = useState("inbox");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter ? { status: filter } : {};
      const { data } = await api.get("/messages", { params });
      setMessages(data.messages);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (tab === "inbox") fetchMessages();
  }, [tab, fetchMessages]);

  return (
    <div>
      <PageHeader title="Inbox & Auto-Reply" subtitle="Your AI agent drafts replies to incoming lead messages." />

      <div className="px-8 pt-4 flex gap-1 border-b border-line">
        {[
          { id: "inbox", label: "Inbox" },
          { id: "settings", label: "Automation settings" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? "border-clay text-clay" : "border-transparent text-stone hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "inbox" ? (
        <div className="p-8">
          <div className="flex gap-2 mb-5">
            {["", "pending", "draft_ready", "replied", "auto_sent"].map((s) => (
              <button
                key={s || "all"}
                onClick={() => setFilter(s)}
                className={`text-xs px-3 py-1.5 rounded-full border capitalize ${
                  filter === s ? "bg-ink text-white border-ink" : "border-line text-stone hover:border-clay"
                }`}
              >
                {s ? s.replace("_", " ") : "All"}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-stone">Loading messages…</p>
          ) : messages.length === 0 ? (
            <div className="card p-12 text-center text-stone">
              No messages yet. When a lead messages you on WhatsApp, SMS, or email, it'll show up here with an AI-drafted reply ready to review.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {messages.map((m) => (
                <MessageCard key={m._id} message={m} onReplied={fetchMessages} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <AutomationTab />
      )}
    </div>
  );
};

export default Inbox;
