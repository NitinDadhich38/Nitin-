const home = "https://www.pranglobal.com";
export const teamAddress = process.env.PRAN_TEAM_EMAIL || "contact@pranglobal.com";
export const sender = process.env.PRAN_FROM_EMAIL || "PRAN Global <contact@pranglobal.com>";

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function pranEmail(subject: string, message: string, internal = false) {
  const title = subject.replace(/[\r\n]+/g, " ").trim();
  const body = message.trim().replace(/\n+PRAN(?:\nhttps:\/\/pranglobal\.com)?$/, "");
  const signature = internal ? "PRAN Global · Operations" : "Warm regards,\nThe PRAN Global team";
  const paragraphs = body.split(/\n{2,}/).map(block => {
    const lines = block.split("\n").map(line => {
      // Only PRAN-owned, known destinations can become buttons.
      const link = line.match(/^(?:Check your request status anytime: |Sign in at |Sign in here: |Please sign in to upload: )?(https:\/\/(?:www\.)?pranglobal\.com\/(?:membership\/(?:request\/status\?token=[\da-f-]{36}|sign-in|account\/documents)|login|onboarding\/kyc))$/i);
      if (!link) return escapeHtml(line);
      const label = link[1].includes("status?") ? "View request status" : link[1].includes("documents") ? "Review documents" : "Sign in to PRAN";
      return '<a style="display:inline-block;margin:12px 0;background:#124634;color:#ffffff;padding:14px 23px;border-radius:6px;font-weight:bold;text-decoration:none" href="' + escapeHtml(link[1]) + '">' + label + ' &#8594;</a>';
    });
    return '<p style="margin:0 0 18px">' + lines.join("<br>") + "</p>";
  }).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f4f2e9;color:#203d32;font:16px/1.65 Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(title)} · PRAN Global</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #d8ded4">
<tr><td style="padding:22px 7%;border-top:5px solid #164633"><img src="${home}/pran.png" alt="PRAN" width="58" height="58" style="vertical-align:middle"> &nbsp; <strong style="letter-spacing:3px;font-size:14px">PRAN GLOBAL</strong></td></tr>
<tr><td style="background:#123d2e;padding:30px 7%;color:white"><span style="font:11px Arial;letter-spacing:2px;color:#d4e7c5">${internal ? "TEAM NOTIFICATION" : "PRAN GLOBAL"}</span>
<h1 style="font:normal 29px/1.25 Georgia,serif;margin:10px 0 0;overflow-wrap:anywhere">${escapeHtml(title)}</h1></td></tr>
<tr><td style="padding:32px 7%;font:16px/1.65 Arial,sans-serif;overflow-wrap:anywhere">${paragraphs}
<div style="margin-top:26px;border-top:1px solid #d6dfd7;padding-top:20px;color:#164633">${signature.replace("\n","<br><strong>")}${internal ? "" : "</strong>"}<br>
<a href="mailto:${teamAddress}" style="color:#176444">${teamAddress}</a> &nbsp;·&nbsp; <a href="${home}" style="color:#176444">pranglobal.com</a></div></td></tr>
<tr><td style="padding:18px 7%;background:#e8eee5;font:13px/1.6 Arial,sans-serif;color:#425d50">${internal ? "For authorised PRAN staff only. Handle personal information privately." : "Keep private links to yourself. We will never ask for a password or a one-time code by email."}<br><a style="color:#295542" href="${home}/legal/privacy">Privacy policy</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: title, html, text: body + "\n\n" + signature + "\n" + teamAddress + "\n" + home };
}

export function requestReceipt(name: string, reference: string, statusUrl: string) {
  return {
    subject: "We received your membership request",
    text: `Hello ${name},\n\nThank you for your interest in PRAN. A member of our team will review your request and contact you through your preferred channel.\n\nReference: ${reference}\nCheck your request status anytime: ${statusUrl}\n\nThere is no charge to apply. If approved, we will confirm your fee and transfer details privately. Once we verify payment, we will invite you to complete a short questionnaire before your interview.`,
  };
}

export function contactReceipt(name: string) {
  return { subject: "Thank you for contacting PRAN", text: `Hello ${name},\n\nWe received your enquiry. Our team will review it and reply to this email address.\n\nIf you have more context to share, simply reply to this email. Please leave out confidential documents and payment details.` };
}
