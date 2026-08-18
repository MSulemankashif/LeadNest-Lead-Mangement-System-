const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

/**
 * Sends a transactional or automation email.
 * @param {Object} opts
 * @param {string} opts.to
 * @param {string} opts.subject
 * @param {string} opts.html
 * @param {string} [opts.text]
 */
const sendEmail = async ({ to, subject, html, text }) => {
  // In development without real SMTP creds, log instead of throwing.
  if (!process.env.SMTP_USER || process.env.SMTP_USER === "apikey_placeholder") {
    console.log("\n[LeadNest] SMTP not configured — email logged instead of sent:");
    console.log({ to, subject });
    return { simulated: true };
  }

  const info = await getTransporter().sendMail({
    from: process.env.EMAIL_FROM || "LeadNest <no-reply@leadnest.app>",
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]+>/g, ""),
  });

  return info;
};

module.exports = sendEmail;
