const URL_REGEX = /(https?:\/\/[^\s<]+)/g;

/**
 * Converts plain text body (with \n newlines) into simple HTML,
 * wraps any URLs so clicks are tracked, and appends an invisible open-tracking pixel.
 */
const buildTrackedHtml = ({ plainText, trackingId, apiUrl }) => {
  const withLinksWrapped = plainText.replace(URL_REGEX, (url) => {
    const redirectUrl = `${apiUrl}/track/click/${trackingId}?url=${encodeURIComponent(url)}`;
    return `<a href="${redirectUrl}" style="color:#C9622A;">${url}</a>`;
  });

  const htmlBody = withLinksWrapped
    .split("\n")
    .map((line) => `<p style="margin:0 0 12px;line-height:1.6;">${line || "&nbsp;"}</p>`)
    .join("");

  const pixel = `<img src="${apiUrl}/track/open/${trackingId}" width="1" height="1" alt="" style="display:none;" />`;

  return `<div style="font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#1B2A2F;">${htmlBody}</div>${pixel}`;
};

module.exports = { buildTrackedHtml };
