import { PrismaClient } from "@prisma/client";
import { Role, UserStatus, TaskPriority, TaskStatus, AttendanceStatus } from "@/types/prisma-enums";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting ERP Portal Database Seed...");

  // 1. Seed Departments
  const engineering = await prisma.department.upsert({
    where: { code: "ENG" },
    update: {},
    create: {
      name: "Engineering",
      code: "ENG",
      description: "Software engineering, infrastructure, QA, and technical systems",
    },
  });

  const product = await prisma.department.upsert({
    where: { code: "PROD" },
    update: {},
    create: {
      name: "Product & Design",
      code: "PROD",
      description: "Product management, UI/UX design, and user research",
    },
  });

  const marketing = await prisma.department.upsert({
    where: { code: "MKT" },
    update: {},
    create: {
      name: "Marketing & Growth",
      code: "MKT",
      description: "Digital marketing, brand communications, and outreach",
    },
  });

  const operations = await prisma.department.upsert({
    where: { code: "OPS" },
    update: {},
    create: {
      name: "Operations & HR",
      code: "OPS",
      description: "People operations, talent acquisition, and office management",
    },
  });

  console.log("✅ Seeded Departments");

  // 2. Hash default passwords
  const defaultPassword = "Password123!";
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminPassword123!";
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const userHash = await bcrypt.hash(defaultPassword, 10);

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@enterprise-erp.com").toLowerCase();

  // 3. Seed Users across all 4 roles
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
    },
    create: {
      name: process.env.ADMIN_NAME || "System Administrator",
      email: adminEmail,
      passwordHash: adminHash,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      designation: "Head of Operations & Systems",
      departmentId: operations.id,
      phone: "+1 555-0101",
    },
  });

  const coordinator = await prisma.user.upsert({
    where: { email: "coordinator@enterprise-erp.com" },
    update: { role: Role.COORDINATOR, status: UserStatus.ACTIVE },
    create: {
      name: "Sarah Chen (Coordinator)",
      email: "coordinator@enterprise-erp.com",
      passwordHash: userHash,
      role: Role.COORDINATOR,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      designation: "Engineering Team Lead",
      departmentId: engineering.id,
      phone: "+1 555-0102",
    },
  });

  const employee = await prisma.user.upsert({
    where: { email: "employee@enterprise-erp.com" },
    update: { role: Role.EMPLOYEE, status: UserStatus.ACTIVE },
    create: {
      name: "Alex Rivera (Employee)",
      email: "employee@enterprise-erp.com",
      passwordHash: userHash,
      role: Role.EMPLOYEE,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      designation: "Senior Frontend Developer",
      departmentId: engineering.id,
      phone: "+1 555-0103",
    },
  });

  const intern = await prisma.user.upsert({
    where: { email: "intern@enterprise-erp.com" },
    update: { role: Role.INTERN, status: UserStatus.ACTIVE },
    create: {
      name: "David Kim (Intern)",
      email: "intern@enterprise-erp.com",
      passwordHash: userHash,
      role: Role.INTERN,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      designation: "Software Engineering Intern",
      departmentId: engineering.id,
      phone: "+1 555-0104",
    },
  });

  console.log("✅ Seeded 4 User Roles (Admin, Coordinator, Employee, Intern)");

  // 4. Seed Tasks (Assigned & Self-Assign Pool)
  const task1 = await prisma.task.upsert({
    where: { id: "seed-task-1" },
    update: {},
    create: {
      id: "seed-task-1",
      title: "Build Responsive Attendance Dashboard",
      description: "Implement interactive daily attendance widgets with real-time GPS coordinate capture and duration calculation.",
      priority: TaskPriority.HIGH,
      status: TaskStatus.IN_PROGRESS,
      createdById: coordinator.id,
      assignedToId: employee.id,
      departmentId: engineering.id,
      isSelfAssignPool: false,
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      estimatedDurationHours: 12,
    },
  });

  const task2 = await prisma.task.upsert({
    where: { id: "seed-task-2" },
    update: {},
    create: {
      id: "seed-task-2",
      title: "Write Vitest Integration Test Suite",
      description: "Add automated tests covering attendance duplicate prevention, role-based access control, and self-assign pool atomic transactions.",
      priority: TaskPriority.URGENT,
      status: TaskStatus.ASSIGNED,
      createdById: admin.id,
      assignedToId: employee.id,
      departmentId: engineering.id,
      isSelfAssignPool: false,
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      estimatedDurationHours: 6,
    },
  });

  // Self-Assign Pool Tasks
  const poolTask1 = await prisma.task.upsert({
    where: { id: "seed-pool-task-1" },
    update: {},
    create: {
      id: "seed-pool-task-1",
      title: "Audit and Optimize Database Prisma Indexes",
      description: "Review query execution plans for attendance and task filtering. Ensure compound indexes are optimal for high-concurrency loads.",
      priority: TaskPriority.HIGH,
      status: TaskStatus.AVAILABLE,
      createdById: coordinator.id,
      departmentId: engineering.id,
      isSelfAssignPool: true,
      allowedRoles: "EMPLOYEE,INTERN",
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      estimatedDurationHours: 8,
    },
  });

  const poolTask2 = await prisma.task.upsert({
    where: { id: "seed-pool-task-2" },
    update: {},
    create: {
      id: "seed-pool-task-2",
      title: "Update API Error Handling Documentation",
      description: "Verify that all backend endpoints return standardized error payloads without leaking database stack traces.",
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.AVAILABLE,
      createdById: coordinator.id,
      departmentId: engineering.id,
      isSelfAssignPool: true,
      allowedRoles: "EMPLOYEE,INTERN",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      estimatedDurationHours: 4,
    },
  });

  const poolTask3 = await prisma.task.upsert({
    where: { id: "seed-pool-task-3" },
    update: {},
    create: {
      id: "seed-pool-task-3",
      title: "Design Employee Onboarding Checklist",
      description: "Draft step-by-step documentation for new intern setup, environment configuration, and attendance compliance guidelines.",
      priority: TaskPriority.LOW,
      status: TaskStatus.AVAILABLE,
      createdById: admin.id,
      departmentId: operations.id,
      isSelfAssignPool: true,
      allowedRoles: "INTERN,EMPLOYEE",
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      estimatedDurationHours: 5,
    },
  });

  console.log("✅ Seeded Tasks & Self-Assign Pool");

  // 5. Seed Attendance Records
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));

  const yesterdayUtc = new Date(todayUtc);
  yesterdayUtc.setDate(yesterdayUtc.getDate() - 1);

  // Yesterday's completed attendance for employee
  await prisma.attendance.upsert({
    where: {
      userId_date: {
        userId: employee.id,
        date: yesterdayUtc,
      },
    },
    update: {},
    create: {
      userId: employee.id,
      date: yesterdayUtc,
      status: AttendanceStatus.PRESENT,
      startTimestamp: new Date(yesterdayUtc.getTime() + 9 * 60 * 60 * 1000), // 09:00
      endTimestamp: new Date(yesterdayUtc.getTime() + 17 * 60 * 60 * 1000 + 30 * 60 * 1000), // 17:30
      durationMinutes: 510,
      startLatitude: 37.7749,
      startLongitude: -122.4194,
      startAccuracy: 12.5,
      endLatitude: 37.7749,
      endLongitude: -122.4194,
      endAccuracy: 10.0,
      isLate: false,
    },
  });

  // Yesterday's completed attendance for intern
  await prisma.attendance.upsert({
    where: {
      userId_date: {
        userId: intern.id,
        date: yesterdayUtc,
      },
    },
    update: {},
    create: {
      userId: intern.id,
      date: yesterdayUtc,
      status: AttendanceStatus.LATE,
      startTimestamp: new Date(yesterdayUtc.getTime() + 9 * 60 * 60 * 1000 + 25 * 60 * 1000), // 09:25 (late)
      endTimestamp: new Date(yesterdayUtc.getTime() + 18 * 60 * 60 * 1000), // 18:00
      durationMinutes: 515,
      startLatitude: 37.7749,
      startLongitude: -122.4194,
      startAccuracy: 15.0,
      isLate: true,
      lateMinutes: 25,
    },
  });

  console.log("✅ Seeded Attendance Records");

  // 6. Seed System Audit Logs
  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SYSTEM_INITIALIZED",
      entity: "SYSTEM",
      details: "ERP Portal system seeded and operational.",
    },
  });

  console.log("🚀 Seed Complete! Ready for login and testing.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
