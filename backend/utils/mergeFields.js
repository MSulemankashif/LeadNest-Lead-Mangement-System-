/**
 * Replaces {{tokens}} in a template string with real values.
 * Unknown tokens are left as an empty string rather than crashing a send.
 */
const renderMergeFields = (text, context) => {
  return text.replace(/{{\s*(\w+)\s*}}/g, (_, key) => {
    const value = context[key];
    return value === undefined || value === null ? "" : String(value);
  });
};

/**
 * Builds the standard merge-field context for a lead + agency + agent.
 */
const buildMergeContext = ({ lead, agency, agent }) => ({
  leadName: lead?.name || "there",
  leadFirstName: lead?.name?.split(" ")[0] || "there",
  propertyInterest: lead?.propertyInterest || "your property search",
  city: lead?.city || "",
  agentName: agent?.name || "",
  businessName: agency?.name || "",
});

const AVAILABLE_MERGE_FIELDS = [
  { token: "{{leadName}}", label: "Lead's full name" },
  { token: "{{leadFirstName}}", label: "Lead's first name" },
  { token: "{{propertyInterest}}", label: "Property they're interested in" },
  { token: "{{city}}", label: "Lead's city" },
  { token: "{{agentName}}", label: "Assigned agent's name" },
  { token: "{{businessName}}", label: "Your agency name" },
];

module.exports = { renderMergeFields, buildMergeContext, AVAILABLE_MERGE_FIELDS };
