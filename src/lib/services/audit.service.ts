import prisma from "@/lib/db/prisma";

export interface LogAuditParams {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: Record<string, any> | string;
  ipAddress?: string;
  userAgent?: string;
}

export async function logAudit({
  userId,
  action,
  entity,
  entityId,
  details,
  ipAddress,
  userAgent,
}: LogAuditParams) {
  try {
    const detailsString = typeof details === "object" ? JSON.stringify(details) : details;
    return await prisma.auditLog.create({
      data: {
        userId,
        action,
        entity,
        entityId,
        details: detailsString,
        ipAddress,
        userAgent,
      },
    });
  } catch (error) {
    console.error("[AuditLog Error]:", error);
  }
}
