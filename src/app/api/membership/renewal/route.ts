import { json, memberCaller, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";

/** Records that the member wants to talk about next year. Sends nothing. */
export async function POST() {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;
  const result = await store.askForRenewal(caller.member.id);
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Recorded. Your contact replies by hand; nothing renews on its own." });
}
