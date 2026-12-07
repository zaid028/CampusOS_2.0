import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/modules/auth/rbac";

const CreateAnnouncementSchema = z.object({
  title: z.string().min(2).max(160),
  body: z.string().min(2).max(2000),
  courseId: z.string().nullable().optional(),
});

export async function GET() {
  const guard = await requireRole(["FACULTY", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const announcements = await prisma.announcement.findMany({
    include: {
      course: { select: { code: true, name: true } },
      author: { select: { name: true, role: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ announcements });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(["FACULTY", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = CreateAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid announcement payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.courseId) {
    const course = await prisma.course.findUnique({
      where: { id: parsed.data.courseId },
    });
    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    if (guard.user.role === "FACULTY" && course.facultyId !== guard.user.id) {
      return NextResponse.json(
        { error: "Forbidden: you do not teach this course" },
        { status: 403 }
      );
    }
  }

  const created = await prisma.announcement.create({
    data: {
      title: parsed.data.title.trim(),
      body: parsed.data.body.trim(),
      courseId: parsed.data.courseId || null,
      authorId: guard.user.id,
    },
  });

  return NextResponse.json({ announcement: created }, { status: 201 });
}
