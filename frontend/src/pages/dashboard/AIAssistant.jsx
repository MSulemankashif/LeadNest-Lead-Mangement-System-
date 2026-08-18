import { useState, useRef, useEffect } from "react";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import api from "../../api/axios";

const SUGGESTIONS = [
  "Kitne leads new stage mein hain?",
  "Kaunse leads follow-up ke liye overdue hain?",
  "Ahmed naam ka lead dhundo",
  "Mujhe aaj ke sabse garam leads dikhao",
];

const AIAssistant = () => {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! Main aapka LeadNest AI assistant hoon. Main aapke leads dekh sakta hoon, notes add kar sakta hoon, aur pipeline stages update kar sakta hoon — bas poochhein.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text) => {
    const content = text ?? input;
    if (!content.trim() || sending) return;

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const { data } = await api.post("/ai/chat", { messages: nextMessages });
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      toast.error(err.message);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Maaf kijiye, kuch masla ho gaya. Dobara try karein." },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    send();
  };

  return (
    <div className="flex flex-col h-screen">
      <PageHeader title="AI Assistant" subtitle="Your personal assistant for lead management." />

      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-lg rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                m.role === "user" ? "bg-ink text-white" : "bg-white border border-line text-ink"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-white border border-line rounded-2xl px-4 py-3 text-sm text-stone">
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 bg-stone rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-stone rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-stone rounded-full animate-bounce" />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length <= 1 && (
        <div className="px-8 pb-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="text-xs px-3 py-1.5 rounded-full border border-line text-stone hover:border-clay hover:text-clay transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="px-8 py-5 border-t border-line bg-white/60 flex gap-3">
        <input
          className="input-field flex-1"
          placeholder="Apne leads ke baare mein poochhein…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={sending || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
};

export default AIAssistant;
