import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth/session";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await getSessionFromRequest(req);

  if (session?.userId) {
    await logAudit({
      userId: session.userId,
      action: "USER_LOGOUT",
      entity: "USER",
      entityId: session.userId,
    });
  }

  return NextResponse.json({ success: true, message: "Logged out successfully." });
}
