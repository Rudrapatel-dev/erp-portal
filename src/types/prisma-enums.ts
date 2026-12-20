export const Role = {
  ADMIN: "ADMIN",
  COORDINATOR: "COORDINATOR",
  EMPLOYEE: "EMPLOYEE",
  INTERN: "INTERN",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const UserStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  PENDING_VERIFICATION: "PENDING_VERIFICATION",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const AttendanceStatus = {
  PRESENT: "PRESENT",
  LATE: "LATE",
  HALF_DAY: "HALF_DAY",
  INCOMPLETE: "INCOMPLETE",
  ABSENT: "ABSENT",
} as const;
export type AttendanceStatus = (typeof AttendanceStatus)[keyof typeof AttendanceStatus];

export const CorrectionStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type CorrectionStatus = (typeof CorrectionStatus)[keyof typeof CorrectionStatus];

export const TaskPriority = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export const TaskStatus = {
  AVAILABLE: "AVAILABLE",
  ASSIGNED: "ASSIGNED",
  IN_PROGRESS: "IN_PROGRESS",
  SUBMITTED_FOR_REVIEW: "SUBMITTED_FOR_REVIEW",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const LeaveType = {
  CASUAL: "CASUAL",
  SICK: "SICK",
  PAID: "PAID",
  UNPAID: "UNPAID",
} as const;
export type LeaveType = (typeof LeaveType)[keyof typeof LeaveType];

export const LeaveStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type LeaveStatus = (typeof LeaveStatus)[keyof typeof LeaveStatus];

export const CalendarDayType = {
  HOLIDAY: "HOLIDAY",
  HALF_DAY: "HALF_DAY",
  EXTRA_WORK_DAY: "EXTRA_WORK_DAY",
  WORKING_OFF_DAY: "WORKING_OFF_DAY",
} as const;
export type CalendarDayType = (typeof CalendarDayType)[keyof typeof CalendarDayType];
