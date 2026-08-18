export const STAGES = ["new", "contacted", "touring", "offer", "closed_won", "closed_lost"];

export const STAGE_LABELS = {
  new: "New",
  contacted: "Contacted",
  touring: "Touring",
  offer: "Offer",
  closed_won: "Closed — Won",
  closed_lost: "Closed — Lost",
};

export const STAGE_STYLES = {
  new: "bg-blue-50 text-blue-700 border-blue-200",
  contacted: "bg-amber-50 text-amber-700 border-amber-200",
  touring: "bg-purple-50 text-purple-700 border-purple-200",
  offer: "bg-clay/10 text-clay border-clay/30",
  closed_won: "bg-moss/10 text-moss border-moss/30",
  closed_lost: "bg-brick/10 text-brick border-brick/30",
};

export const CHANNEL_LABELS = { whatsapp: "WhatsApp", sms: "SMS", email: "Email" };

export const PROPERTY_TYPES = ["apartment", "house", "plot", "commercial", "other"];
export const PROPERTY_STATUSES = ["available", "reserved", "sold", "rented"];

export const PROPERTY_STATUS_STYLES = {
  available: "bg-moss/10 text-moss border-moss/30",
  reserved: "bg-amber-50 text-amber-700 border-amber-200",
  sold: "bg-stone/10 text-stone border-stone/20",
  rented: "bg-blue-50 text-blue-700 border-blue-200",
};

export const TASK_TYPES = ["call", "email", "showing", "meeting", "other"];
export const TASK_TYPE_ICONS = { call: "📞", email: "✉️", showing: "🏠", meeting: "🤝", other: "📌" };

export const formatPKR = (n) => {
  if (n === undefined || n === null) return "—";
  if (n >= 10000000) return `PKR ${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `PKR ${(n / 100000).toFixed(1)} Lac`;
  return `PKR ${n.toLocaleString()}`;
};
