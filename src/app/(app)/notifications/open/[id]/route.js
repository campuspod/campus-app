import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { markRead } from "@/lib/server/notifications";

// Opening a notification marks it read (own notifications only) and follows its internal link.
export async function GET(request, { params }) {
  const { id } = await params;
  const origin = new URL(request.url).origin;
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL(`/login?next=/notifications`, origin), 303);
  const db = getDb();
  const link = db ? await markRead(db, session.user.id, id).catch(() => null) : null;
  const safe = typeof link === "string" && link.startsWith("/") && !link.startsWith("//") ? link : "/notifications";
  return NextResponse.redirect(new URL(safe, origin), 303);
}
