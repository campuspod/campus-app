import { NextResponse } from "next/server";

// GET form target for the "Current event" selector (works without JavaScript).
export function GET(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") || "";
  const target = /^[a-f0-9]{24}$/.test(id) ? `/organizer/${id}` : "/organizer";
  return NextResponse.redirect(new URL(target, url.origin), 303);
}
