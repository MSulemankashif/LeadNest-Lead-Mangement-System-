const wrapper = (title, bodyHtml) => `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#F2EFE9;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F2EFE9;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #E4DFD3;">
          <tr>
            <td style="background:#1B2A2F;padding:24px 32px;">
              <span style="color:#EFE2C0;font-size:20px;font-weight:700;letter-spacing:0.5px;">LeadNest</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;color:#1B2A2F;">
              <h2 style="margin:0 0 16px;font-size:20px;">${title}</h2>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#F7F5EF;color:#8A8478;font-size:12px;">
              Sent by LeadNest — Lead management for real estate teams.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const button = (url, label) => `
  <a href="${url}" style="display:inline-block;margin-top:8px;padding:12px 24px;background:#C9622A;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">${label}</a>
`;

exports.verifyEmailTemplate = ({ name, verifyUrl }) =>
  wrapper(
    `Welcome, ${name} 👋`,
    `<p style="line-height:1.6;color:#4A453D;">Confirm your email address to activate your LeadNest account and start managing your leads.</p>
     ${button(verifyUrl, "Verify email address")}
     <p style="margin-top:24px;font-size:13px;color:#8A8478;">This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>`
  );

exports.resetPasswordTemplate = ({ name, resetUrl }) =>
  wrapper(
    `Reset your password`,
    `<p style="line-height:1.6;color:#4A453D;">Hi ${name}, we received a request to reset your LeadNest password.</p>
     ${button(resetUrl, "Reset password")}
     <p style="margin-top:24px;font-size:13px;color:#8A8478;">This link expires in 1 hour. If you didn't request this, your password is still safe — just ignore this email.</p>`
  );

exports.welcomeAgentTemplate = ({ name, agencyName, loginUrl, tempPassword }) =>
  wrapper(
    `You've been added to ${agencyName}`,
    `<p style="line-height:1.6;color:#4A453D;">Hi ${name}, an account was created for you on LeadNest so you can start working your assigned leads.</p>
     <p style="line-height:1.6;color:#4A453D;"><strong>Email:</strong> ${name}<br/><strong>Temporary password:</strong> ${tempPassword}</p>
     ${button(loginUrl, "Log in to LeadNest")}
     <p style="margin-top:24px;font-size:13px;color:#8A8478;">Please change your password after your first login.</p>`
  );
