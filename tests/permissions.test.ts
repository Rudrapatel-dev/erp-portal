import { describe, it, expect } from "vitest";
import { Role } from "../src/types/prisma-enums";
import {
  isAdmin,
  isCoordinator,
  isEmployee,
  isIntern,
  canManageUsers,
  canManageDepartments,
  canAssignTasks,
  canCreateSelfAssignTasks,
  canReviewTasks,
  canViewAllAttendance,
  canViewDepartmentAttendance,
  canSelfAssign,
  canTrackAttendance,
} from "../src/lib/auth/permissions";

describe("Role-Based Access Control (RBAC) Permissions", () => {
  it("should grant Admin full administrative access", () => {
    expect(isAdmin(Role.ADMIN)).toBe(true);
    expect(canManageUsers(Role.ADMIN)).toBe(true);
    expect(canManageDepartments(Role.ADMIN)).toBe(true);
    expect(canViewAllAttendance(Role.ADMIN)).toBe(true);
    expect(canAssignTasks(Role.ADMIN)).toBe(true);
    expect(canCreateSelfAssignTasks(Role.ADMIN)).toBe(true);
    expect(canReviewTasks(Role.ADMIN)).toBe(true);
  });

  it("should restrict Coordinator from user management while allowing task & department attendance management", () => {
    expect(isAdmin(Role.COORDINATOR)).toBe(false);
    expect(isCoordinator(Role.COORDINATOR)).toBe(true);
    expect(canManageUsers(Role.COORDINATOR)).toBe(false);
    expect(canManageDepartments(Role.COORDINATOR)).toBe(false);
    expect(canViewAllAttendance(Role.COORDINATOR)).toBe(false);
    expect(canViewDepartmentAttendance(Role.COORDINATOR)).toBe(true);
    expect(canAssignTasks(Role.COORDINATOR)).toBe(true);
    expect(canCreateSelfAssignTasks(Role.COORDINATOR)).toBe(true);
    expect(canReviewTasks(Role.COORDINATOR)).toBe(true);
  });

  it("should enforce Employee permissions without elevated privilege", () => {
    expect(isEmployee(Role.EMPLOYEE)).toBe(true);
    expect(canManageUsers(Role.EMPLOYEE)).toBe(false);
    expect(canAssignTasks(Role.EMPLOYEE)).toBe(false);
    expect(canViewAllAttendance(Role.EMPLOYEE)).toBe(false);
    expect(canTrackAttendance(Role.EMPLOYEE)).toBe(true);
  });

  it("should enforce Intern permissions without elevated privilege", () => {
    expect(isIntern(Role.INTERN)).toBe(true);
    expect(canManageUsers(Role.INTERN)).toBe(false);
    expect(canAssignTasks(Role.INTERN)).toBe(false);
    expect(canTrackAttendance(Role.INTERN)).toBe(true);
  });

  it("should ensure ALL four roles have Self Assign access", () => {
    expect(canSelfAssign(Role.ADMIN)).toBe(true);
    expect(canSelfAssign(Role.COORDINATOR)).toBe(true);
    expect(canSelfAssign(Role.EMPLOYEE)).toBe(true);
    expect(canSelfAssign(Role.INTERN)).toBe(true);
  });
});
