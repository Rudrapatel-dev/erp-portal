const fs = require('fs');

const jsAppend = `
exports.Role = { ADMIN: 'ADMIN', COORDINATOR: 'COORDINATOR', EMPLOYEE: 'EMPLOYEE', INTERN: 'INTERN' };
exports.UserStatus = { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE', PENDING_VERIFICATION: 'PENDING_VERIFICATION' };
exports.AttendanceStatus = { PRESENT: 'PRESENT', LATE: 'LATE', HALF_DAY: 'HALF_DAY', INCOMPLETE: 'INCOMPLETE', ABSENT: 'ABSENT' };
exports.CorrectionStatus = { PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' };
exports.TaskPriority = { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH', URGENT: 'URGENT' };
exports.TaskStatus = { AVAILABLE: 'AVAILABLE', ASSIGNED: 'ASSIGNED', IN_PROGRESS: 'IN_PROGRESS', SUBMITTED_FOR_REVIEW: 'SUBMITTED_FOR_REVIEW', COMPLETED: 'COMPLETED', CANCELLED: 'CANCELLED' };
exports.LeaveType = { CASUAL: 'CASUAL', SICK: 'SICK', PAID: 'PAID', UNPAID: 'UNPAID' };
exports.LeaveStatus = { PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' };
`;

const dtsAppend = `
export declare const Role: { readonly ADMIN: 'ADMIN'; readonly COORDINATOR: 'COORDINATOR'; readonly EMPLOYEE: 'EMPLOYEE'; readonly INTERN: 'INTERN'; };
export declare type Role = (typeof Role)[keyof typeof Role];
export declare const UserStatus: { readonly ACTIVE: 'ACTIVE'; readonly INACTIVE: 'INACTIVE'; readonly PENDING_VERIFICATION: 'PENDING_VERIFICATION'; };
export declare type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];
export declare const AttendanceStatus: { readonly PRESENT: 'PRESENT'; readonly LATE: 'LATE'; readonly HALF_DAY: 'HALF_DAY'; readonly INCOMPLETE: 'INCOMPLETE'; readonly ABSENT: 'ABSENT'; };
export declare type AttendanceStatus = (typeof AttendanceStatus)[keyof typeof AttendanceStatus];
export declare const CorrectionStatus: { readonly PENDING: 'PENDING'; readonly APPROVED: 'APPROVED'; readonly REJECTED: 'REJECTED'; };
export declare type CorrectionStatus = (typeof CorrectionStatus)[keyof typeof CorrectionStatus];
export declare const TaskPriority: { readonly LOW: 'LOW'; readonly MEDIUM: 'MEDIUM'; readonly HIGH: 'HIGH'; readonly URGENT: 'URGENT'; };
export declare type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];
export declare const TaskStatus: { readonly AVAILABLE: 'AVAILABLE'; readonly ASSIGNED: 'ASSIGNED'; readonly IN_PROGRESS: 'IN_PROGRESS'; readonly SUBMITTED_FOR_REVIEW: 'SUBMITTED_FOR_REVIEW'; readonly COMPLETED: 'COMPLETED'; readonly CANCELLED: 'CANCELLED'; };
export declare type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];
export declare const LeaveType: { readonly CASUAL: 'CASUAL'; readonly SICK: 'SICK'; readonly PAID: 'PAID'; readonly UNPAID: 'UNPAID'; };
export declare type LeaveType = (typeof LeaveType)[keyof typeof LeaveType];
export declare const LeaveStatus: { readonly PENDING: 'PENDING'; readonly APPROVED: 'APPROVED'; readonly REJECTED: 'REJECTED'; };
export declare type LeaveStatus = (typeof LeaveStatus)[keyof typeof LeaveStatus];
`;

if (fs.existsSync('./node_modules/@prisma/client/index.js')) {
  fs.appendFileSync('./node_modules/@prisma/client/index.js', jsAppend);
}
if (fs.existsSync('./node_modules/.prisma/client/index.js')) {
  fs.appendFileSync('./node_modules/.prisma/client/index.js', jsAppend);
}
if (fs.existsSync('./node_modules/@prisma/client/index.d.ts')) {
  fs.appendFileSync('./node_modules/@prisma/client/index.d.ts', dtsAppend);
}
if (fs.existsSync('./node_modules/.prisma/client/index.d.ts')) {
  fs.appendFileSync('./node_modules/.prisma/client/index.d.ts', dtsAppend);
}

console.log('Enums attached successfully');
