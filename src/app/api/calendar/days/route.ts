import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { Role, CalendarDayType } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const startStr = searchParams.get("start");
    const endStr = searchParams.get("end");

    const where: any = {};
    if (startStr && endStr) {
      where.date = {
        gte: new Date(startStr),
        lte: new Date(endStr),
      };
    }

    const calendarDays = await prisma.calendarDay.findMany({
      where,
      orderBy: { date: "asc" },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({ calendarDays });
  } catch (error) {
    console.error("Get calendar days error:", error);
    return NextResponse.json({ error: "Failed to load calendar days." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user || (user.role !== Role.ADMIN && user.role !== Role.COORDINATOR)) {
      return NextResponse.json(
        { error: "Only Admins and Coordinators can manage calendar schedule days." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { date, type, title, description } = body;

    if (!date || !type || !title) {
      return NextResponse.json(
        { error: "Date, day type, and title are required." },
        { status: 400 }
      );
    }

    if (!Object.values(CalendarDayType).includes(type)) {
      return NextResponse.json(
        { error: `Invalid day type. Allowed: ${Object.values(CalendarDayType).join(", ")}` },
        { status: 400 }
      );
    }

    // Normalize date to UTC midnight for consistent day-level matching
    const dateOnly = new Date(date);
    dateOnly.setUTCHours(0, 0, 0, 0);

    const calendarDay = await prisma.calendarDay.upsert({
      where: { date: dateOnly },
      create: {
        date: dateOnly,
        type,
        title: title.trim(),
        description: description?.trim() || null,
        createdById: user.id,
      },
      update: {
        type,
        title: title.trim(),
        description: description?.trim() || null,
        createdById: user.id,
      },
    });

    await logAudit({
      userId: user.id,
      action: "CALENDAR_DAY_CONFIGURED",
      entity: "CALENDAR_DAY",
      entityId: calendarDay.id,
      details: { date: calendarDay.date, type, title },
    });

    return NextResponse.json({ success: true, calendarDay });
  } catch (error) {
    console.error("Save calendar day error:", error);
    return NextResponse.json({ error: "Failed to save calendar day." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user || (user.role !== Role.ADMIN && user.role !== Role.COORDINATOR)) {
      return NextResponse.json(
        { error: "Only Admins and Coordinators can delete calendar schedule days." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const date = searchParams.get("date");

    if (!id && !date) {
      return NextResponse.json({ error: "id or date query parameter is required." }, { status: 400 });
    }

    if (id) {
      await prisma.calendarDay.delete({ where: { id } });
    } else if (date) {
      const dateOnly = new Date(date);
      dateOnly.setUTCHours(0, 0, 0, 0);
      await prisma.calendarDay.deleteMany({ where: { date: dateOnly } });
    }

    return NextResponse.json({ success: true, message: "Calendar day deleted successfully." });
  } catch (error) {
    console.error("Delete calendar day error:", error);
    return NextResponse.json({ error: "Failed to delete calendar day." }, { status: 500 });
  }
}
