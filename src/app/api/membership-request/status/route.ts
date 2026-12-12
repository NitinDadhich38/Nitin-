import { NextResponse } from "next/server";
import * as store from "@/lib/membership/store";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token")?.trim() ?? "";
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "A valid status token is required." }, { status: 400 });
  }
  const req = await store.requestByToken(token);
  if (!req) {
    return NextResponse.json({ error: "No request matched that status link." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, request: req });
}
