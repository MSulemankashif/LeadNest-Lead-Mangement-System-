import { useState } from "react";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";

const milestones = [
  {
    phase: "Phase 1",
    title: "Accounts & workspace foundation",
    status: "live",
    items: [
      "Agency workspace + role-based accounts (owner / admin / agent)",
      "Secure login with lockout after failed attempts",
      "Email verification & password reset",
      "Team invitations",
    ],
  },
  {
    phase: "Phase 2",
    title: "Lead management core + AI Agent",
    status: "live",
    items: [
      "Lead pipeline (New → Contacted → Touring → Offer → Closed), notes, assignment",
      "AI personal assistant — ask about leads, it looks up data and acts on it",
      "AI auto-reply agent — drafts (or auto-sends) replies to WhatsApp/SMS/email messages",
    ],
  },
  {
    phase: "Phase 3",
    title: "Email campaigns",
    status: "live",
    items: [
      "Template library with merge fields ({{leadFirstName}}, {{propertyInterest}}, etc.)",
      "Multi-step drip sequences with per-step delays, manual or auto-enrollment by stage",
      "Open & click tracking, auto-stop when a lead replies",
    ],
  },
  {
    phase: "Phase 4",
    title: "Properties, calendar & client portal",
    status: "live",
    items: [
      "Property listings — link leads to the exact units they're interested in",
      "Follow-up calendar — calls, showings, and reminders, assignable per agent",
      "Shareable client portal link — a read-only page for each lead's matched properties",
    ],
  },
  {
    phase: "Phase 5",
    title: "Reporting & polish",
    status: "live",
    items: [
      "Pipeline KPIs — conversion rate, avg. days to close, overdue tasks",
      "Conversion funnel and leads-by-source charts",
      "Agent performance leaderboard (owner/admin view)",
      "Email campaign performance summary",
      "Production deployment config (Docker, env validation, security headers)",
    ],
  },
];

const statusStyles = {
  live: "bg-moss/10 text-moss border-moss/20",
  next: "bg-clay/10 text-clay border-clay/20",
  planned: "bg-stone/10 text-stone border-stone/20",
};

const statusLabel = { live: "Live now", next: "Up next", planned: "Planned" };

const Overview = () => {
  const { user, refresh } = useAuth();
  const [resending, setResending] = useState(false);

  const resendVerification = async () => {
    setResending(true);
    try {
      // Re-registering isn't right; in Phase 1 the verify email is sent at signup.
      // This calls forgot-password style resend isn't wired separately, so we just inform the user.
      toast.success("Check the inbox you signed up with for the verification link.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.name?.split(" ")[0] || ""}`}
        subtitle="Here's where your LeadNest workspace stands."
      />

      <div className="p-8 space-y-6">
        {!user?.isEmailVerified && (
          <div className="card p-4 flex items-center justify-between border-clay/30 bg-clay/5">
            <div>
              <p className="font-medium text-ink">Verify your email address</p>
              <p className="text-sm text-stone">We sent a verification link when you signed up.</p>
            </div>
            <button onClick={resendVerification} className="btn-ghost text-sm" disabled={resending}>
              Got it
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-5">
            <p className="text-sm text-stone mb-1">Your role</p>
            <p className="text-xl font-semibold capitalize">{user?.role}</p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-stone mb-1">Workspace status</p>
            <p className="text-xl font-semibold">Active</p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-stone mb-1">Build progress</p>
            <p className="text-xl font-semibold">5 of 5 — complete</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          <a href="/dashboard/leads" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">Leads →</p>
            <p className="text-sm text-stone mt-1">Manage every inquiry.</p>
          </a>
          <a href="/dashboard/inbox" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">Inbox →</p>
            <p className="text-sm text-stone mt-1">AI-drafted replies.</p>
          </a>
          <a href="/dashboard/assistant" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">AI Assistant →</p>
            <p className="text-sm text-stone mt-1">Ask about your pipeline.</p>
          </a>
          <a href="/dashboard/email" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">Campaigns →</p>
            <p className="text-sm text-stone mt-1">Drip sequences.</p>
          </a>
          <a href="/dashboard/properties" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">Properties →</p>
            <p className="text-sm text-stone mt-1">Your listings.</p>
          </a>
          <a href="/dashboard/calendar" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">Calendar →</p>
            <p className="text-sm text-stone mt-1">Follow-ups & showings.</p>
          </a>
          <a href="/dashboard/reports" className="card p-5 hover:shadow-soft transition-shadow">
            <p className="font-medium">Reports →</p>
            <p className="text-sm text-stone mt-1">Pipeline performance.</p>
          </a>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Build roadmap</h2>
          <div className="space-y-3">
            {milestones.map((m) => (
              <div key={m.phase} className="card p-5 flex items-start gap-5">
                <div className="w-16 shrink-0 text-xs font-semibold text-stone pt-1">{m.phase}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-medium text-ink">{m.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${statusStyles[m.status]}`}>
                      {statusLabel[m.status]}
                    </span>
                  </div>
                  <ul className="text-sm text-stone space-y-1 list-disc list-inside">
                    {m.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Overview;
