import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/modules/auth/rbac";

const CreateAssignmentSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(2).max(160),
  description: z.string().min(2).max(1000),
  dueDate: z.string().min(1),
});

export async function GET() {
  const guard = await requireRole(["FACULTY", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const where = guard.user.role === "FACULTY" ? { createdById: guard.user.id } : {};

  const assignments = await prisma.assignment.findMany({
    where,
    include: {
      course: { select: { code: true, name: true } },
    },
    orderBy: { dueDate: "asc" },
  });

  return NextResponse.json({ assignments });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(["FACULTY", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = CreateAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid assignment payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const course = await prisma.course.findUnique({
    where: { id: parsed.data.courseId },
    include: { enrollments: { select: { studentId: true } } },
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

  const due = new Date(parsed.data.dueDate);
  if (Number.isNaN(due.getTime())) {
    return NextResponse.json({ error: "Invalid dueDate" }, { status: 400 });
  }

  const created = await prisma.$transaction(async (tx) => {
    const assignment = await tx.assignment.create({
      data: {
        courseId: course.id,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        dueDate: due,
        createdById: guard.user.id,
      },
    });

    if (course.enrollments.length > 0) {
      await tx.assignmentSubmission.createMany({
        data: course.enrollments.map((e) => ({
          assignmentId: assignment.id,
          studentId: e.studentId,
          status: "PENDING",
        })),
      });
    }

    return assignment;
  });

  return NextResponse.json({ assignment: created }, { status: 201 });
}
