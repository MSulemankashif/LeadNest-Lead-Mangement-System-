# LeadNest — Real Estate Lead Management & Email Automation

A full-stack lead management system for real estate agencies: multi-agent
workspaces, secure authentication, and (in upcoming phases) a lead pipeline,
email automation, property listings, and reporting.

This is the **complete build — all 5 phases**, fully working end to end.

## What's built in Phase 5 (new — final phase)

- **Reports dashboard** — pipeline KPIs (total leads, conversion rate,
  average days to close, overdue tasks), a conversion funnel chart, and a
  leads-by-source breakdown.
- **Agent performance** (owner/admin view) — assigned leads, won/lost,
  conversion rate, and task completion per team member, sorted by deals won.
- **Email campaign performance** — aggregate sent/opened/clicked/replied
  rates across every campaign.
- **Production deployment config** — `Dockerfile`s for both backend and
  frontend, `docker-compose.yml` for a one-command stack (Mongo + API +
  Nginx-served frontend), environment validation that refuses to boot on
  missing/weak secrets, graceful shutdown handling, gzip compression, and a
  full `DEPLOYMENT.md` walkthrough for both Docker and split-hosting
  (Render/Vercel/Atlas) deployments.

## What's built in Phase 4

- **Property listings** — full CRUD, status tracking (available / reserved /
  sold / rented), photos (via image URLs), and a searchable/filterable grid.
- **Lead ↔ property linking** — link any lead to the specific listings
  they're interested in, from either the property page or the lead page.
  The AI assistant can also search properties and link them for you.
- **Follow-up calendar** — tasks (call, email, showing, meeting, other) with
  due dates, assignment per agent, overdue flags, and a day-grouped view.
  Every lead's page shows its own open follow-ups inline.
- **Client portal** — every lead gets a unique, unguessable link
  (`/portal/:token`) with **no login required**, showing a branded page of
  just the properties you've linked to them and their agent's contact info.
  Perfect for texting or emailing directly to a client on WhatsApp.

## What's built in Phase 3

- **Template library** — reusable email templates with merge fields
  (`{{leadFirstName}}`, `{{propertyInterest}}`, `{{businessName}}`, etc.),
  categorized (welcome, follow-up, listing share, reminder, closing).
- **Drip campaigns** — multi-step email sequences with a per-step delay
  (e.g. "send immediately, then wait 2 days, then wait 5 days…"). Each
  campaign can auto-enroll leads the moment they enter a chosen pipeline
  stage, or be enrollment-by-hand only.
- **Background scheduler** — a cron job (`node-cron`, every 5 minutes)
  checks for due sequence steps and sends them via the same SMTP setup from
  Phase 1, no separate email service needed.
- **Open & click tracking** — every campaign email gets an invisible
  tracking pixel and click-tracked links; the campaign detail page shows
  sent/opened/clicked counts per lead.
- **Reply detection & auto-stop** — a campaign can be set to automatically
  exit a lead the moment they reply, so they don't keep getting drip emails
  after they've engaged. Since this build isn't wired to a real inbound-email
  webhook yet (e.g. SendGrid Inbound Parse), each lead's page has a
  "Simulate lead replying" button that exercises the exact same stop-logic a
  real webhook would trigger.
- **AI assistant integration** — the Phase 2 assistant can now list active
  campaigns and enroll a lead into one when you ask it to.

## What's built in Phase 2

- **Lead pipeline** — leads move through New → Contacted → Touring → Offer →
  Closed (Won/Lost). Full CRUD, search, filters, assignment, activity
  timeline, and manual notes.
- **AI Personal Assistant** (`/dashboard/assistant`) — a real tool-using AI
  agent, not a scripted chatbot. It calls backend tools to look up pipeline
  stats, search leads, pull a lead's full history, add notes, and change
  pipeline stages — all scoped strictly to your agency's data.
- **AI Auto-Reply Agent** (`/dashboard/inbox`) — when a lead messages on
  WhatsApp/SMS/email, the AI drafts a reply grounded in that lead's context
  and conversation history. You review and send, or turn on auto-send per
  channel to skip review entirely. Tone, signature, and custom instructions
  are configurable per agency.
- **Message simulator** — since this build isn't wired to a real WhatsApp
  Business API / Twilio account yet, each lead's page has a "Simulate a
  message" tool that hits the same `/api/messages/inbound` endpoint a real
  webhook would call. Swapping in a real provider later is a matter of
  pointing their webhook at that endpoint — no AI logic changes needed.

### Setting up the AI agent

Add an Anthropic API key to `backend/.env`:

```
ANTHROPIC_API_KEY=your_key_from_console.anthropic.com
ANTHROPIC_MODEL=claude-sonnet-5
```

Without a key, the rest of the app works normally — the assistant and
auto-reply drafting just return a clear "not configured yet" message instead
of failing silently.

## What's built in Phase 1

- **Multi-tenant workspaces** — each real estate agency gets its own
  workspace (`Agency` model) with plan-based limits (agents, leads, emails/mo).
- **Role-based accounts** — `owner` (agency creator), `admin`, `agent`.
- **Registration** — creates an agency + owner account in one step.
- **Login** — bcrypt password hashing, JWT sessions (header + httpOnly
  cookie), account lockout after 5 failed attempts (15 min), rate limiting.
- **Email verification** — branded email sent on signup.
- **Forgot / reset password** — time-limited, single-use tokens; never
  reveals whether an email is registered.
- **Change password / update profile** while logged in.
- **Team invitations** — owners/admins invite agents or admins by email,
  who receive a temporary password.
- **React dashboard shell** — sidebar navigation, protected routes, roadmap
  view showing what's live vs. what's next.

## Roadmap — complete ✅

| Phase | Scope |
|---|---|
| 1 ✅ | Accounts, auth, workspace foundation |
| 2 ✅ | Lead pipeline, AI personal assistant, AI auto-reply agent |
| 3 ✅ | Email campaigns — templates, drip sequences, tracking |
| 4 ✅ | Property listings, follow-up calendar, client portal |
| 5 ✅ | Reports, agent performance, production deployment config |

All five phases are built and working. See `DEPLOYMENT.md` for how to ship this to production.

## Tech stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, Nodemailer
- **Frontend:** React 18, Vite, React Router, Tailwind CSS, Axios

## Getting started

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI, JWT_SECRET, and SMTP_* (SendGrid/Mailgun/Gmail)
npm run dev
```

The API runs on `http://localhost:5000`. Without SMTP credentials configured,
emails are logged to the console instead of sent, so you can test the full
signup/reset flow locally without an email provider.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173` and proxies `/api` requests to the
backend automatically (see `vite.config.js`).

### 3. Try it

1. Go to `http://localhost:5173/register` and create an agency workspace.
2. Log in, visit **Team** and invite an agent (check your backend console
   log for the invite email if SMTP isn't configured yet).
3. Visit **Settings** to update your profile or password.

## Project structure

```
leadnest/
├── backend/
│   ├── config/db.js
│   ├── models/          Agency, User, Lead, Activity, Message, AutomationSettings,
│   │                     EmailTemplate, Campaign, CampaignEnrollment, EmailLog,
│   │                     Property, Task
│   ├── controllers/     authController, leadController, messageController,
│   │                     aiController, automationController, templateController,
│   │                     campaignController, emailTrackingController,
│   │                     propertyController, taskController, portalController,
│   │                     reportController
│   ├── services/         aiService.js (Anthropic tool-calling agent),
│   │                     campaignService.js (enrollment + sending logic),
│   │                     scheduler.js (cron — processes due drip steps)
│   ├── routes/           authRoutes, leadRoutes, messageRoutes, aiRoutes,
│   │                     automationRoutes, templateRoutes, campaignRoutes,
│   │                     trackingRoutes, propertyRoutes, taskRoutes, portalRoutes,
│   │                     reportRoutes
│   ├── middleware/       auth.js, errorHandler.js
│   ├── utils/            generateToken, sendEmail, emailTemplates, mergeFields, emailTracking
│   ├── Dockerfile, .dockerignore
│   └── server.js
└── frontend/
    └── src/
        ├── api/axios.js
        ├── context/AuthContext.jsx
        ├── components/   AuthLayout, ProtectedRoute, PageHeader, AddLeadModal,
        │                  TemplateModal, CampaignModal, AddPropertyModal, AddTaskModal
        ├── layouts/       DashboardLayout (sidebar nav)
        ├── utils/stages.js
        ├── pages/
        │   ├── Login, Register, ForgotPassword, ResetPassword, VerifyEmail, Portal (public)
        │   └── dashboard/ Overview, Leads, LeadDetail, Inbox, AIAssistant,
        │                   EmailCampaigns, CampaignDetail, Properties, PropertyDetail,
        │                   Calendar, Reports, Team, Settings
        ├── Dockerfile, nginx.conf, .dockerignore
docker-compose.yml
DEPLOYMENT.md
```

## How the AI agent works (for your client's peace of mind)

- **Data scoping:** every tool the AI can call takes the agency ID from the
  logged-in user's session — never from the AI's own output — so it can only
  ever see or touch that one agency's leads.
- **Personal assistant:** uses Anthropic's tool-calling. The model decides
  when it needs data (e.g. "how many new leads today") and calls a backend
  tool (`get_lead_stats`, `search_leads`, etc.); results are fed back to it
  before it answers, so numbers are real, not guessed.
- **Auto-reply:** drafts are generated per-message using that lead's recent
  conversation + stage, with the agency's configured tone/signature/custom
  instructions. Auto-send is off by default — an agent reviews and sends
  unless the owner explicitly turns on auto-send for a channel.

## Notes for production

- Set `NODE_ENV=production`, a strong random `JWT_SECRET`, and real SMTP
  credentials before going live.
- Swap `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` for SendGrid, Mailgun, or any
  SMTP-compatible provider — no code changes needed.
- MongoDB Atlas is recommended for hosted deployments.
