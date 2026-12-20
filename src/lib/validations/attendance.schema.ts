import { z } from "zod";

export const startAttendanceSchema = z.object({
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  accuracy: z.number().optional().nullable(),
});

export const stopAttendanceSchema = z.object({
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  accuracy: z.number().optional().nullable(),
});

export const attendanceCorrectionSchema = z.object({
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  requestedStartTime: z.string(),
  requestedEndTime: z.string().optional().nullable(),
  reason: z.string().min(5, "Reason must be at least 5 characters"),
});

export const reviewCorrectionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().optional(),
});
