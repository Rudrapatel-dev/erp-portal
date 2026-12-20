import { verifySessionToken, UserSessionPayload } from "./jwt";
import prisma from "@/lib/db/prisma";
import { Role } from "@/types/prisma-enums";

export async function getSessionFromRequest(req: Request): Promise<UserSessionPayload | null> {
  try {
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }
    const token = authHeader.substring(7).trim();
    if (!token) return null;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function getCurrentUser(req: Request) {
  const session = await getSessionFromRequest(req);
  if (!session?.userId) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        department: true,
      },
    });

    if (!user || user.status !== "ACTIVE") {
      return null;
    }

    return user;
  } catch (error) {
    console.error("Error fetching current user from token:", error);
    return null;
  }
}

export async function requireAuth(req: Request) {
  const user = await getCurrentUser(req);
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(req: Request, allowedRoles: Role[]) {
  const user = await requireAuth(req);
  if (!allowedRoles.includes(user.role as Role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
