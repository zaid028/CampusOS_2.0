import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { FacultyDashboardClient } from "@/components/dashboard/FacultyDashboardClient";

export default async function FacultyDashboardPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "FACULTY") {
    redirect("/login");
  }

  const facultyId = session.user.id;

  const [courses, assignments, announcements] = await Promise.all([
    prisma.course.findMany({
      where: { facultyId },
      include: {
        enrollments: {
          include: {
            student: { select: { id: true, name: true, email: true, identifier: true } },
          },
          orderBy: { student: { identifier: "asc" } },
        },
      },
      orderBy: { code: "asc" },
    }),
    prisma.assignment.findMany({
      where: { createdById: facultyId },
      include: { course: { select: { code: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.announcement.findMany({
      where: { authorId: facultyId },
      include: { course: { select: { code: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <FacultyDashboardClient
      faculty={{
        id: session.user.id,
        name: session.user.name,
        identifier: session.user.identifier,
      }}
      courses={courses.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        semester: c.semester,
        students: c.enrollments.map((e) => e.student),
      }))}
      initialAssignments={assignments.map((a) => ({
        id: a.id,
        courseCode: a.course.code,
        title: a.title,
        dueDate: a.dueDate.toISOString(),
      }))}
      initialAnnouncements={announcements.map((n) => ({
        id: n.id,
        title: n.title,
        courseCode: n.course?.code ?? "CAMPUS",
        createdAt: n.createdAt.toISOString(),
      }))}
    />
  );
}
