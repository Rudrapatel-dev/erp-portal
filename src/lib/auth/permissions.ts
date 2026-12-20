import { Role } from "@/types/prisma-enums";

export function isAdmin(role: Role): boolean {
  return role === Role.ADMIN;
}

export function isCoordinator(role: Role): boolean {
  return role === Role.COORDINATOR;
}

export function isEmployee(role: Role): boolean {
  return role === Role.EMPLOYEE;
}

export function isIntern(role: Role): boolean {
  return role === Role.INTERN;
}

export function canManageUsers(role: Role): boolean {
  return role === Role.ADMIN;
}

export function canManageDepartments(role: Role): boolean {
  return role === Role.ADMIN;
}

export function canApproveAttendanceCorrections(role: Role): boolean {
  return role === Role.ADMIN;
}

export function canViewAuditLogs(role: Role): boolean {
  return role === Role.ADMIN;
}

export function canAssignTasks(role: Role): boolean {
  return role === Role.ADMIN || role === Role.COORDINATOR;
}

export function canCreateSelfAssignTasks(role: Role): boolean {
  return role === Role.ADMIN || role === Role.COORDINATOR;
}

export function canReviewTasks(role: Role): boolean {
  return role === Role.ADMIN || role === Role.COORDINATOR;
}

export function canViewAllAttendance(role: Role): boolean {
  return role === Role.ADMIN;
}

export function canViewDepartmentAttendance(role: Role): boolean {
  return role === Role.ADMIN || role === Role.COORDINATOR;
}

export function canAccessReports(role: Role): boolean {
  return role === Role.ADMIN || role === Role.COORDINATOR;
}

export function canSelfAssign(role: Role): boolean {
  return [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN].includes(role);
}

export function canTrackAttendance(role: Role): boolean {
  return [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN].includes(role);
}
