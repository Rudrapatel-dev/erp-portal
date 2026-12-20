import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, validatePasswordStrength } from "../src/lib/auth/password";
import { createSessionToken, verifySessionToken } from "../src/lib/auth/jwt";
import { registerSchema } from "../src/lib/validations/auth.schema";
import { Role } from "../src/types/prisma-enums";

describe("Authentication & Security Module", () => {
  it("should validate password strength rules", () => {
    expect(validatePasswordStrength("short").isValid).toBe(false);
    expect(validatePasswordStrength("alllowercase123").isValid).toBe(false);
    expect(validatePasswordStrength("ALLUPPERCASE123").isValid).toBe(false);
    expect(validatePasswordStrength("NoNumberHere!").isValid).toBe(false);
    expect(validatePasswordStrength("StrongPassword123!").isValid).toBe(true);
  });

  it("should securely hash and verify passwords with bcrypt", async () => {
    const password = "SuperSecretPassword123!";
    const hash = await hashPassword(password);

    expect(hash).not.toBe(password);
    expect(hash.startsWith("$2a$") || hash.startsWith("$2b$")).toBe(true);

    const isMatch = await verifyPassword(password, hash);
    expect(isMatch).toBe(true);

    const isWrongMatch = await verifyPassword("WrongPassword123!", hash);
    expect(isWrongMatch).toBe(false);
  });

  it("should create and verify signed JWT session tokens", async () => {
    const sessionPayload = {
      userId: "user_test_123",
      email: "engineer@company.com",
      role: Role.EMPLOYEE,
      name: "Engineering Test",
      departmentId: "dept_456",
    };

    const token = await createSessionToken(sessionPayload, "2h");
    expect(typeof token).toBe("string");
    expect(token.split(".").length).toBe(3);

    const decoded = await verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe("user_test_123");
    expect(decoded?.role).toBe(Role.EMPLOYEE);
    expect(decoded?.email).toBe("engineer@company.com");
  });

  it("should reject public registration trying to claim Admin or Coordinator role", () => {
    const validRegistration = {
      name: "Alex Trainee",
      email: "alex@company.com",
      password: "SecurePassword123!",
      role: Role.EMPLOYEE,
    };
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);

    const maliciousAdminRegistration = {
      name: "Malicious Admin",
      email: "hacker@company.com",
      password: "SecurePassword123!",
      role: Role.ADMIN,
    };
    const result = registerSchema.safeParse(maliciousAdminRegistration);
    expect(result.success).toBe(false);
  });
});
