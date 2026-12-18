const {pranEmail,contactReceipt,requestReceipt}=require("../src/lib/pran-email.ts");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const url="https://www.pranglobal.com/membership/request/status?token=00000000-0000-0000-0000-000000000000";
for(const r of [contactReceipt("<img onerror=bad>"),requestReceipt("<img onerror=bad>","REQ-EXAMPLE",url)]){
  const mail=pranEmail(r.subject,r.text);
  assert(!mail.html.includes("<img onerror"));
  assert(mail.html.includes("&lt;img"));
  assert(mail.html.includes("contact@pranglobal.com"));
  assert(mail.text.includes("contact@pranglobal.com"));
  if(r.text.includes(url))assert(mail.html.includes('href="'+url+'"'));
}
for(const [name,subject,label] of [
 ["magic-link","Your secure PRAN sign-in link","Sign in to PRAN"],
 ["confirmation","Confirm your PRAN email address","Confirm email"],
 ["recovery","Reset your PRAN password","Reset password"],
]){
  const mail=pranEmail(subject,"Hello,\n\nUse the button below in the browser where you requested this link.\n\nhttps://www.pranglobal.com/membership/sign-in\n\nIf you did not request this email, you can safely ignore it.");
  const html=mail.html.replace("https://www.pranglobal.com/membership/sign-in","{{ .ConfirmationURL }}").replace("Sign in to PRAN &#8594;",label+" &#8594;");
  assert(html.includes('href="{{ .ConfirmationURL }}"'));
  const file="supabase/templates/"+name+".html";
  if(process.argv.includes("--write"))fs.writeFileSync(file,html);
  else assert.equal(fs.readFileSync(file,"utf8").replaceAll("\r\n","\n"),html);
}
console.log("Email HTML, escaping, text fallback, CTA and three Auth templates passed");
