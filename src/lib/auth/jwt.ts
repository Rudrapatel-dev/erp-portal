import { SignJWT, jwtVerify } from "jose";
import { Role } from "@/types/prisma-enums";

const JWT_SECRET_STRING = process.env.JWT_SECRET || "erp-management-system-ultra-secure-key-2026-fallback-32chars";
const SECRET_KEY = new TextEncoder().encode(JWT_SECRET_STRING);

export interface UserSessionPayload {
  userId: string;
  email: string;
  role: Role;
  name: string;
  departmentId?: string | null;
}

export async function createSessionToken(payload: UserSessionPayload, expiresIn: string = "7d"): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(SECRET_KEY);
}

export async function verifySessionToken(token: string): Promise<UserSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      role: payload.role as Role,
      name: payload.name as string,
      departmentId: (payload.departmentId as string) || null,
    };
  } catch {
    return null;
  }
}
