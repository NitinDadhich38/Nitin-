import { json, memberCaller, readJson, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";

export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ value?: "private" | "public" }>(request);
  if (body?.value !== "private" && body?.value !== "public") {
    return json({ error: "Choose private or public." }, 400);
  }
  const result = await store.setRecognition(caller.member.id, body.value);
  if (!result.ok) return refusal(result);
  return json({
    ok: true,
    message:
      body.value === "public"
        ? "Recorded. Your name would appear beside your number only after verification, and never before March."
        : "Recorded. Your number alone would appear, and only if you ever choose otherwise.",
  });
}
