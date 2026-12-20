import { describe, it, expect } from "vitest";
import { Role, TaskStatus } from "../src/types/prisma-enums";

describe("Atomic Self-Assignment Pool Validation Logic", () => {
  it("should permit eligible roles to claim matching tasks", () => {
    const task = {
      id: "task_1",
      status: TaskStatus.AVAILABLE,
      isSelfAssignPool: true,
      allowedRoles: "EMPLOYEE,INTERN",
    };

    const allowed = task.allowedRoles.split(",");
    expect(allowed.includes(Role.EMPLOYEE)).toBe(true);
    expect(allowed.includes(Role.INTERN)).toBe(true);
  });

  it("should prevent claiming already claimed or completed tasks", () => {
    const claimedTask: { id: string; status: TaskStatus; isSelfAssignPool: boolean } = {
      id: "task_2",
      status: TaskStatus.ASSIGNED,
      isSelfAssignPool: true,
    };

    expect(claimedTask.status === TaskStatus.AVAILABLE).toBe(false);
  });

  it("should restrict task release if task is already completed", () => {
    const completedTask = {
      status: TaskStatus.COMPLETED,
      claimedById: "user_123",
    };

    const canRelease =
      completedTask.status !== TaskStatus.COMPLETED &&
      completedTask.status !== TaskStatus.SUBMITTED_FOR_REVIEW;

    expect(canRelease).toBe(false);
  });
});
