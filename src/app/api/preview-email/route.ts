import { contactReceipt, pranEmail, requestReceipt } from "@/lib/pran-email";

export function GET(request: Request) {
  if (process.env.NODE_ENV !== "development" || process.env.PRAN_REVIEW !== "1") return new Response(null, { status: 404 });
  const receipt = new URL(request.url).searchParams.has("contact")
    ? contactReceipt("Aarav")
    : requestReceipt("Aarav", "REQ-SAMPLE", "https://www.pranglobal.com/membership/request/status?token=00000000-0000-0000-0000-000000000000");
  const html = pranEmail(receipt.subject, receipt.text).html
    .replace("https://www.pranglobal.com/pran.png", "/pran.png")
    .replace(/href="https:\/\/www.pranglobal.com\/membership\/request\/status[^"]+"/, 'href="#preview"');
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
