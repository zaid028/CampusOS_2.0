import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { computeAcademicPriorities } from "@/modules/priority-engine/score";
import { StudentDashboardClient } from "@/components/dashboard/StudentDashboardClient";

export default async function StudentDashboardPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "STUDENT") {
    redirect("/login");
  }

  const studentId = session.user.id;
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId },
    include: {
      course: {
        include: { faculty: { select: { name: true } } },
      },
    },
  });

  const courseIds = enrollments.map((e) => e.courseId);

  const [attendanceRecords, assignments, submissions, exams, announcements] =
    await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { studentId, courseId: { in: courseIds } },
      }),
      prisma.assignment.findMany({
        where: { courseId: { in: courseIds } },
        include: { course: { select: { code: true, name: true } } },
        orderBy: { dueDate: "asc" },
      }),
      prisma.assignmentSubmission.findMany({ where: { studentId } }),
      prisma.exam.findMany({
        where: { courseId: { in: courseIds } },
        include: { course: { select: { code: true, name: true } } },
        orderBy: { examDate: "asc" },
      }),
      prisma.announcement.findMany({
        where: { OR: [{ courseId: null }, { courseId: { in: courseIds } }] },
        include: {
          course: { select: { code: true } },
          author: { select: { name: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

  const submissionMap = new Map(submissions.map((s) => [s.assignmentId, s.status]));

  const subjects = enrollments.map((enr) => {
    const records = attendanceRecords.filter((r) => r.courseId === enr.courseId);
    const total = records.length;
    const present = records.filter((r) => r.status === "PRESENT").length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 100;
    return {
      courseId: enr.course.id,
      code: enr.course.code,
      name: enr.course.name,
      facultyName: enr.course.faculty.name,
      present,
      total,
      percentage,
      isLowAttendance: total > 0 && percentage < 75,
    };
  });

  const formattedAssignments = assignments.map((a) => ({
    id: a.id,
    courseId: a.courseId,
    courseCode: a.course.code,
    courseName: a.course.name,
    title: a.title,
    description: a.description,
    dueDate: a.dueDate.toISOString(),
    status: (submissionMap.get(a.id) ?? "PENDING") as "PENDING" | "SUBMITTED",
  }));

  const formattedExams = exams.map((e) => ({
    id: e.id,
    courseId: e.courseId,
    courseCode: e.course.code,
    courseName: e.course.name,
    title: e.title,
    examDate: e.examDate.toISOString(),
    venue: e.venue,
  }));

  const priorities = computeAcademicPriorities({
    assignments: formattedAssignments,
    subjects,
    exams: formattedExams,
  });

  return (
    <StudentDashboardClient
      initialData={{
        student: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          identifier: session.user.identifier,
        },
        priorities,
        subjects,
        assignments: formattedAssignments,
        announcements: announcements.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          courseCode: n.course?.code ?? "CAMPUS",
          authorName: n.author.name,
          authorRole: n.author.role,
          createdAt: n.createdAt.toISOString(),
        })),
      }}
    />
  );
}
