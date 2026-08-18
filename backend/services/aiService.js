const Lead = require("../models/Lead");
const Activity = require("../models/Activity");
const User = require("../models/User");
const Campaign = require("../models/Campaign");
const Property = require("../models/Property");
const Task = require("../models/Task");
const { enrollLead } = require("./campaignService");

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

const callClaude = async ({ system, messages, tools, max_tokens = 1200 }) => {
  if (!process.env.ANTHROPIC_API_KEY) {
    const err = new Error(
      "AI agent isn't configured yet — add ANTHROPIC_API_KEY to backend/.env to enable it."
    );
    err.code = "AI_NOT_CONFIGURED";
    throw err;
  }

  const res = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      max_tokens,
      system,
      messages,
      tools,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`AI request failed (${res.status}): ${body.slice(0, 300)}`);
  }

  return res.json();
};

// ------------------------------------------------------------------
// Tool definitions the assistant can call, scoped to one agency only.
// The agencyId is captured in closures below — never taken from the model.
// ------------------------------------------------------------------
const buildTools = () => [
  {
    name: "get_lead_stats",
    description:
      "Get a snapshot of the agency's lead pipeline: counts per stage, leads with no follow-up date set, and leads overdue for follow-up.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "search_leads",
    description:
      "Search leads by name, phone, city, stage, or assigned agent. Use this to find specific leads or lists matching criteria.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free text to match against name, phone, or email" },
        stage: {
          type: "string",
          enum: ["new", "contacted", "touring", "offer", "closed_won", "closed_lost"],
        },
        city: { type: "string" },
        limit: { type: "integer", description: "Max results, default 10" },
      },
    },
  },
  {
    name: "get_lead_details",
    description: "Get full details and recent activity timeline for one specific lead by its ID.",
    input_schema: {
      type: "object",
      properties: { leadId: { type: "string" } },
      required: ["leadId"],
    },
  },
  {
    name: "add_note_to_lead",
    description: "Add a note to a lead's activity timeline — use when the user asks you to log or remember something about a lead.",
    input_schema: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        note: { type: "string" },
      },
      required: ["leadId", "note"],
    },
  },
  {
    name: "update_lead_stage",
    description: "Move a lead to a different pipeline stage.",
    input_schema: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        stage: {
          type: "string",
          enum: ["new", "contacted", "touring", "offer", "closed_won", "closed_lost"],
        },
      },
      required: ["leadId", "stage"],
    },
  },
  {
    name: "list_campaigns",
    description: "List the agency's active email drip campaigns, so you know what's available to enroll a lead into.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "enroll_lead_in_campaign",
    description: "Enroll a lead into an email drip campaign by campaign ID. The lead must have an email address.",
    input_schema: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        campaignId: { type: "string" },
      },
      required: ["leadId", "campaignId"],
    },
  },
  {
    name: "search_properties",
    description: "Search the agency's property listings by city, type, status, or price range — useful for matching a lead to a property.",
    input_schema: {
      type: "object",
      properties: {
        city: { type: "string" },
        type: { type: "string", enum: ["apartment", "house", "plot", "commercial", "other"] },
        status: { type: "string", enum: ["available", "reserved", "sold", "rented"] },
        maxPrice: { type: "number" },
        limit: { type: "integer" },
      },
    },
  },
  {
    name: "link_property_to_lead",
    description: "Mark a lead as interested in a specific property listing.",
    input_schema: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        propertyId: { type: "string" },
      },
      required: ["leadId", "propertyId"],
    },
  },
  {
    name: "create_task",
    description: "Create a follow-up task or reminder (call, email, showing, meeting) for a lead, due at a specific date/time.",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        type: { type: "string", enum: ["call", "email", "showing", "meeting", "other"] },
        leadId: { type: "string" },
        dueDate: { type: "string", description: "ISO 8601 date-time string" },
        notes: { type: "string" },
      },
      required: ["title", "dueDate"],
    },
  },
  {
    name: "list_upcoming_tasks",
    description: "List upcoming or overdue follow-up tasks for the current user.",
    input_schema: {
      type: "object",
      properties: {
        limit: { type: "integer" },
      },
    },
  },
];

// Executes a tool call against the DB, scoped strictly to agencyId + optionally actorUserId for writes
const executeTool = async (name, input, { agencyId, actorUserId }) => {
  switch (name) {
    case "get_lead_stats": {
      const stages = await Lead.aggregate([
        { $match: { agency: agencyId, isArchived: false } },
        { $group: { _id: "$stage", count: { $sum: 1 } } },
      ]);
      const now = new Date();
      const overdueCount = await Lead.countDocuments({
        agency: agencyId,
        isArchived: false,
        nextFollowUpAt: { $ne: null, $lt: now },
      });
      const noFollowUpCount = await Lead.countDocuments({
        agency: agencyId,
        isArchived: false,
        nextFollowUpAt: null,
        stage: { $nin: ["closed_won", "closed_lost"] },
      });
      const totalLeads = await Lead.countDocuments({ agency: agencyId, isArchived: false });
      return { totalLeads, byStage: stages, overdueFollowUps: overdueCount, noFollowUpSet: noFollowUpCount };
    }

    case "search_leads": {
      const filter = { agency: agencyId, isArchived: false };
      if (input.stage) filter.stage = input.stage;
      if (input.city) filter.city = new RegExp(input.city, "i");
      if (input.query) {
        filter.$or = [
          { name: new RegExp(input.query, "i") },
          { phone: new RegExp(input.query, "i") },
          { email: new RegExp(input.query, "i") },
        ];
      }
      const leads = await Lead.find(filter)
        .limit(Math.min(input.limit || 10, 25))
        .sort({ updatedAt: -1 })
        .populate("assignedTo", "name")
        .lean();
      return leads.map((l) => ({
        id: l._id,
        name: l.name,
        phone: l.phone,
        stage: l.stage,
        city: l.city,
        propertyInterest: l.propertyInterest,
        assignedTo: l.assignedTo?.name || "Unassigned",
        nextFollowUpAt: l.nextFollowUpAt,
        score: l.score,
      }));
    }

    case "get_lead_details": {
      const lead = await Lead.findOne({ _id: input.leadId, agency: agencyId })
        .populate("assignedTo", "name")
        .lean();
      if (!lead) return { error: "Lead not found in this agency." };
      const activities = await Activity.find({ lead: lead._id, agency: agencyId })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();
      return { lead, recentActivity: activities.map((a) => ({ type: a.type, content: a.content, at: a.createdAt })) };
    }

    case "add_note_to_lead": {
      const lead = await Lead.findOne({ _id: input.leadId, agency: agencyId });
      if (!lead) return { error: "Lead not found in this agency." };
      await Activity.create({
        agency: agencyId,
        lead: lead._id,
        type: "ai_note",
        content: input.note,
        actor: actorUserId || null,
        actorIsAI: true,
      });
      return { success: true, message: `Note added to ${lead.name}.` };
    }

    case "update_lead_stage": {
      const lead = await Lead.findOne({ _id: input.leadId, agency: agencyId });
      if (!lead) return { error: "Lead not found in this agency." };
      const fromStage = lead.stage;
      lead.stage = input.stage;
      await lead.save();
      await Activity.create({
        agency: agencyId,
        lead: lead._id,
        type: "status_change",
        content: `Stage changed from "${fromStage}" to "${input.stage}" by AI assistant.`,
        actor: actorUserId || null,
        actorIsAI: true,
        meta: { fromStage, toStage: input.stage },
      });
      return { success: true, message: `${lead.name} moved to "${input.stage}".` };
    }

    case "list_campaigns": {
      const campaigns = await Campaign.find({ agency: agencyId, isActive: true }).select("name description triggerStage steps");
      return campaigns.map((c) => ({
        id: c._id,
        name: c.name,
        description: c.description,
        triggerStage: c.triggerStage,
        stepCount: c.steps.length,
      }));
    }

    case "enroll_lead_in_campaign": {
      const lead = await Lead.findOne({ _id: input.leadId, agency: agencyId });
      if (!lead) return { error: "Lead not found in this agency." };
      if (!lead.email) return { error: "This lead has no email address on file." };

      const enrollment = await enrollLead({ campaignId: input.campaignId, leadId: lead._id, agencyId });
      if (!enrollment) return { error: "Could not enroll — campaign may be inactive or lead already enrolled." };

      await Activity.create({
        agency: agencyId,
        lead: lead._id,
        type: "ai_note",
        content: `AI assistant enrolled this lead into an email campaign.`,
        actor: actorUserId || null,
        actorIsAI: true,
      });

      return { success: true, message: `${lead.name} enrolled in the campaign.` };
    }

    case "search_properties": {
      const filter = { agency: agencyId, isArchived: false };
      if (input.city) filter.city = new RegExp(input.city, "i");
      if (input.type) filter.type = input.type;
      if (input.status) filter.status = input.status;
      if (input.maxPrice) filter.price = { $lte: input.maxPrice };

      const properties = await Property.find(filter)
        .limit(Math.min(input.limit || 10, 20))
        .sort({ updatedAt: -1 })
        .lean();

      return properties.map((p) => ({
        id: p._id,
        title: p.title,
        type: p.type,
        status: p.status,
        price: p.price,
        city: p.city,
        bedrooms: p.bedrooms,
      }));
    }

    case "link_property_to_lead": {
      const lead = await Lead.findOne({ _id: input.leadId, agency: agencyId });
      const property = await Property.findOne({ _id: input.propertyId, agency: agencyId });
      if (!lead || !property) return { error: "Lead or property not found in this agency." };

      if (!lead.interestedProperties.some((p) => p.toString() === property._id.toString())) {
        lead.interestedProperties.push(property._id);
        await lead.save();
        await Activity.create({
          agency: agencyId,
          lead: lead._id,
          type: "ai_note",
          content: `AI assistant linked this lead to property "${property.title}".`,
          actor: actorUserId || null,
          actorIsAI: true,
        });
      }

      return { success: true, message: `Linked ${lead.name} to "${property.title}".` };
    }

    case "create_task": {
      if (!input.leadId) {
        const task = await Task.create({
          agency: agencyId,
          title: input.title,
          type: input.type || "other",
          notes: input.notes,
          dueDate: new Date(input.dueDate),
          assignedTo: actorUserId,
          createdBy: actorUserId,
        });
        return { success: true, message: `Task "${task.title}" created.`, taskId: task._id };
      }

      const lead = await Lead.findOne({ _id: input.leadId, agency: agencyId });
      if (!lead) return { error: "Lead not found in this agency." };

      const task = await Task.create({
        agency: agencyId,
        title: input.title,
        type: input.type || "other",
        notes: input.notes,
        lead: lead._id,
        dueDate: new Date(input.dueDate),
        assignedTo: lead.assignedTo || actorUserId,
        createdBy: actorUserId,
      });

      return { success: true, message: `Task "${task.title}" created for ${lead.name}.`, taskId: task._id };
    }

    case "list_upcoming_tasks": {
      const tasks = await Task.find({
        agency: agencyId,
        assignedTo: actorUserId,
        completed: false,
      })
        .populate("lead", "name")
        .sort({ dueDate: 1 })
        .limit(Math.min(input.limit || 10, 20))
        .lean();

      return tasks.map((t) => ({
        title: t.title,
        type: t.type,
        dueDate: t.dueDate,
        lead: t.lead?.name || null,
        overdue: new Date(t.dueDate) < new Date(),
      }));
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
};

/**
 * Runs the tool-calling agent loop for the personal assistant chat.
 * @param {Object} opts
 * @param {Array}  opts.history - prior chat turns [{role, content}]
 * @param {String} opts.agencyId
 * @param {String} opts.actorUserId
 * @param {String} opts.agencyName
 * @param {String} opts.userName
 */
const runAssistantAgent = async ({ history, agencyId, actorUserId, agencyName, userName }) => {
  const system = `You are the LeadNest AI assistant — a personal assistant for a real estate agency owner/agent named ${userName} at "${agencyName}".
You have tools to look up and update their lead pipeline, enroll leads into email drip campaigns, search property listings, link leads to properties, and create follow-up tasks/reminders. Use them whenever a question needs real data — never guess numbers.
Be concise and direct, like a sharp human assistant, not a generic chatbot. Use Pakistani real estate context naturally (PKR, local cities) when relevant.
When you take an action (adding a note, changing a stage), confirm plainly what you did.
If asked something outside lead management, politely redirect to what you can help with.`;

  const tools = buildTools();
  let messages = [...history];
  const toolLog = [];

  // Agent loop — allow up to 5 tool round-trips before forcing a final answer
  for (let step = 0; step < 5; step++) {
    const response = await callClaude({ system, messages, tools });

    const toolUseBlocks = response.content.filter((b) => b.type === "tool_use");

    if (toolUseBlocks.length === 0) {
      const textBlock = response.content.find((b) => b.type === "text");
      return { reply: textBlock?.text || "", toolLog };
    }

    // Execute each requested tool call
    messages.push({ role: "assistant", content: response.content });

    const toolResults = [];
    for (const block of toolUseBlocks) {
      const result = await executeTool(block.name, block.input || {}, { agencyId, actorUserId });
      toolLog.push({ tool: block.name, input: block.input, result });
      toolResults.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: JSON.stringify(result),
      });
    }

    messages.push({ role: "user", content: toolResults });
  }

  return { reply: "I ran into trouble finishing that request — try rephrasing or asking something more specific.", toolLog };
};

/**
 * Generates a draft reply for an inbound lead message (auto-reply agent).
 */
const generateReplyDraft = async ({ lead, message, recentMessages, settings }) => {
  const system = `You are drafting a ${settings.tone} reply on behalf of a real estate business${
    settings.businessName ? ` called "${settings.businessName}"` : ""
  } to a prospective client's message on ${message.channel}.
Keep it short (2-4 sentences), natural, and helpful — never robotic. Don't invent property details, prices, or availability you don't have; if asked something you can't know, offer to check and follow up.
${settings.customInstructions ? `Additional instructions from the business owner: ${settings.customInstructions}` : ""}
${settings.signature ? `End with this signature exactly: "${settings.signature}"` : ""}
Respond with ONLY the reply text — no preamble, no quotes, no explanation.`;

  const conversationContext = recentMessages
    .map((m) => `${m.direction === "inbound" ? "Lead" : "Agent"}: ${m.body}`)
    .join("\n");

  const userPrompt = `Lead name: ${lead.name}
Property interest: ${lead.propertyInterest || "not specified"}
Pipeline stage: ${lead.stage}

Recent conversation:
${conversationContext || "(no prior messages)"}

Latest message to reply to: "${message.body}"`;

  const response = await callClaude({
    system,
    messages: [{ role: "user", content: userPrompt }],
    max_tokens: 300,
  });

  const textBlock = response.content.find((b) => b.type === "text");
  return textBlock?.text?.trim() || "";
};

module.exports = { runAssistantAgent, generateReplyDraft };
