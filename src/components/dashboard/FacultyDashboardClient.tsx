"use client";

import React, { useState } from "react";
import { Check, ClipboardList, Megaphone, Calendar } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BracketLabel } from "@/components/brand/BracketLabel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDueDate } from "@/lib/utils";

interface EnrolledStudent {
  id: string;
  name: string;
  email: string;
  identifier: string;
}

interface FacultyCourse {
  id: string;
  code: string;
  name: string;
  semester: number;
  students: EnrolledStudent[];
}

interface AssignmentSummary {
  id: string;
  courseCode: string;
  title: string;
  dueDate: string;
}

interface AnnouncementSummary {
  id: string;
  title: string;
  courseCode: string;
  createdAt: string;
}

export function FacultyDashboardClient({
  faculty,
  courses,
  initialAssignments,
  initialAnnouncements,
}: {
  faculty: { id: string; name: string; identifier: string };
  courses: FacultyCourse[];
  initialAssignments: AssignmentSummary[];
  initialAnnouncements: AnnouncementSummary[];
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id ?? "");
  const activeCourse = courses.find((c) => c.id === selectedCourseId) ?? courses[0];

  const [attendanceDate, setAttendanceDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [statusMap, setStatusMap] = useState<Record<string, "PRESENT" | "ABSENT">>({});
  const [attendanceMsg, setAttendanceMsg] = useState<string | null>(null);

  const [assignTitle, setAssignTitle] = useState("");
  const [assignDesc, setAssignDesc] = useState("");
  const [assignDue, setAssignDue] = useState("");
  const [assignments, setAssignments] = useState(initialAssignments);
  const [assignMsg, setAssignMsg] = useState<string | null>(null);

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [annMsg, setAnnMsg] = useState<string | null>(null);

  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examVenue, setExamVenue] = useState("");
  const [examMsg, setExamMsg] = useState<string | null>(null);

  const getStudentStatus = (studentId: string): "PRESENT" | "ABSENT" =>
    statusMap[studentId] ?? "PRESENT";

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    setAttendanceMsg(null);

    const entries = activeCourse.students.map((s) => ({
      studentId: s.id,
      status: getStudentStatus(s.id),
    }));

    const res = await fetch("/api/faculty/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: activeCourse.id,
        date: attendanceDate,
        entries,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      setAttendanceMsg(`Saved attendance for ${json.count} students (${activeCourse.code}).`);
    } else {
      const err = await res.json();
      setAttendanceMsg(err.error ?? "Failed to save attendance.");
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    setAssignMsg(null);

    const res = await fetch("/api/faculty/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: activeCourse.id,
        title: assignTitle,
        description: assignDesc,
        dueDate: assignDue,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      setAssignments((prev) => [
        {
          id: json.assignment.id,
          courseCode: activeCourse.code,
          title: json.assignment.title,
          dueDate: json.assignment.dueDate,
        },
        ...prev,
      ]);
      setAssignTitle("");
      setAssignDesc("");
      setAssignDue("");
      setAssignMsg(`Assignment published to ${activeCourse.code}.`);
    } else {
      const err = await res.json();
      setAssignMsg(err.error ?? "Failed to create assignment.");
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnMsg(null);

    const res = await fetch("/api/faculty/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: annTitle,
        body: annBody,
        courseId: activeCourse?.id ?? null,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      setAnnouncements((prev) => [
        {
          id: json.announcement.id,
          title: json.announcement.title,
          courseCode: activeCourse?.code ?? "CAMPUS",
          createdAt: json.announcement.createdAt,
        },
        ...prev,
      ]);
      setAnnTitle("");
      setAnnBody("");
      setAnnMsg("Announcement posted.");
    } else {
      const err = await res.json();
      setAnnMsg(err.error ?? "Failed to post announcement.");
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    setExamMsg(null);

    const res = await fetch("/api/faculty/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: activeCourse.id,
        title: examTitle,
        examDate,
        venue: examVenue,
      }),
    });

    if (res.ok) {
      setExamTitle("");
      setExamDate("");
      setExamVenue("");
      setExamMsg(`Exam scheduled for ${activeCourse.code}.`);
    } else {
      const err = await res.json();
      setExamMsg(err.error ?? "Failed to schedule exam.");
    }
  };

  return (
    <DashboardShell role="FACULTY" userName={faculty.name} identifier={faculty.identifier}>
      <div className="flex flex-col gap-8">
        {/* Course Selector */}
        <div className="flex flex-wrap items-center justify-between gap-4 border border-black/15 bg-white p-5">
          <div>
            <BracketLabel variant="bracket" className="text-[#3051A1]">
              ACTIVE COURSE CONTEXT
            </BracketLabel>
            <h1 className="mt-1 font-display text-2xl font-bold uppercase">
              {activeCourse ? `${activeCourse.code} — ${activeCourse.name}` : "NO COURSES ASSIGNED"}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {courses.map((c) => (
              <Button
                key={c.id}
                size="sm"
                variant={c.id === activeCourse?.id ? "default" : "outline"}
                onClick={() => setSelectedCourseId(c.id)}
              >
                {c.code}
              </Button>
            ))}
          </div>
        </div>

        {/* Mark Attendance + Create Assignment */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="bg-white lg:col-span-6">
            <CardHeader className="border-b border-black/10">
              <div className="flex items-center justify-between">
                <div>
                  <BracketLabel variant="bracket" className="text-[#EE3834]">
                    ATTENDANCE REGISTER
                  </BracketLabel>
                  <CardTitle className="mt-1">MARK ATTENDANCE</CardTitle>
                </div>
                <Check className="size-5 text-[#EE3834]" />
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleSaveAttendance} className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="att-date" className="font-mono text-xs uppercase">
                    SESSION DATE
                  </label>
                  <Input
                    id="att-date"
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="max-w-44"
                    required
                  />
                </div>

                <div className="max-h-72 divide-y divide-black/10 overflow-y-auto border border-black/10">
                  {activeCourse?.students.map((stu) => {
                    const st = getStudentStatus(stu.id);
                    return (
                      <div
                        key={stu.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div>
                          <p className="font-sans text-sm font-medium">{stu.name}</p>
                          <p className="font-mono text-[10px] text-[#6B7280]">
                            {stu.identifier}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setStatusMap((p) => ({ ...p, [stu.id]: "PRESENT" }))
                            }
                            className={`border px-2.5 py-1 font-mono text-[11px] font-bold ${
                              st === "PRESENT"
                                ? "border-[#3051A1] bg-[#3051A1] text-white"
                                : "border-black/20 bg-white text-[#0D0D0D]"
                            }`}
                          >
                            P
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStatusMap((p) => ({ ...p, [stu.id]: "ABSENT" }))
                            }
                            className={`border px-2.5 py-1 font-mono text-[11px] font-bold ${
                              st === "ABSENT"
                                ? "border-[#EE3834] bg-[#EE3834] text-white"
                                : "border-black/20 bg-white text-[#0D0D0D]"
                            }`}
                          >
                            A
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {attendanceMsg && (
                  <p className="font-mono text-xs text-[#3051A1]">{attendanceMsg}</p>
                )}

                <Button type="submit" disabled={!activeCourse}>
                  SAVE ATTENDANCE
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-white lg:col-span-6">
            <CardHeader className="border-b border-black/10">
              <div className="flex items-center justify-between">
                <div>
                  <BracketLabel variant="bracket">PUBLISH WORK</BracketLabel>
                  <CardTitle className="mt-1">CREATE ASSIGNMENT</CardTitle>
                </div>
                <ClipboardList className="size-5 text-[#3051A1]" />
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleCreateAssignment} className="flex flex-col gap-3">
                <Input
                  placeholder="Assignment title (e.g. Lab 5: Deadlock Avoidance)"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  required
                />
                <Input
                  placeholder="Description / submission instructions"
                  value={assignDesc}
                  onChange={(e) => setAssignDesc(e.target.value)}
                  required
                />
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="due-date" className="font-mono text-xs uppercase">
                    DUE DATE
                  </label>
                  <Input
                    id="due-date"
                    type="datetime-local"
                    value={assignDue}
                    onChange={(e) => setAssignDue(e.target.value)}
                    className="max-w-60"
                    required
                  />
                </div>
                {assignMsg && (
                  <p className="font-mono text-xs text-[#3051A1]">{assignMsg}</p>
                )}
                <Button type="submit" disabled={!activeCourse}>
                  CREATE ASSIGNMENT
                </Button>
              </form>

              <div className="mt-6 border-t border-black/10 pt-4">
                <span className="font-mono text-[11px] uppercase text-[#6B7280]">
                  RECENT ASSIGNMENTS ({assignments.length})
                </span>
                <div className="mt-2 flex max-h-40 flex-col gap-2 overflow-y-auto">
                  {assignments.slice(0, 6).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between border border-black/10 px-3 py-2 text-xs"
                    >
                      <span className="font-medium">
                        <strong className="font-mono text-[#3051A1]">{a.courseCode}</strong>{" "}
                        {a.title}
                      </span>
                      <span className="font-mono text-[10px] text-[#6B7280]">
                        {formatDueDate(a.dueDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Post Announcement + Schedule Exam */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="bg-white lg:col-span-6">
            <CardHeader className="border-b border-black/10">
              <div className="flex items-center justify-between">
                <div>
                  <BracketLabel variant="bracket" className="text-[#EE3834]">
                    NOTICE BOARD
                  </BracketLabel>
                  <CardTitle className="mt-1">POST ANNOUNCEMENT</CardTitle>
                </div>
                <Megaphone className="size-5 text-[#EE3834]" />
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handlePostAnnouncement} className="flex flex-col gap-3">
                <Input
                  placeholder="Announcement title"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  required
                />
                <textarea
                  placeholder="Announcement message body..."
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  required
                  rows={3}
                  className="w-full border border-[var(--input)] bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
                {annMsg && <p className="font-mono text-xs text-[#3051A1]">{annMsg}</p>}
                <Button type="submit">POST ANNOUNCEMENT</Button>
              </form>

              <div className="mt-5 flex flex-col gap-2">
                {announcements.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between border border-black/10 px-3 py-2 text-xs"
                  >
                    <span>{n.title}</span>
                    <Badge variant="outline">{n.courseCode}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white lg:col-span-6">
            <CardHeader className="border-b border-black/10">
              <div className="flex items-center justify-between">
                <div>
                  <BracketLabel variant="bracket">PRIORITY ENGINE FEED</BracketLabel>
                  <CardTitle className="mt-1">SCHEDULE EXAM</CardTitle>
                </div>
                <Calendar className="size-5 text-[#3051A1]" />
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleCreateExam} className="flex flex-col gap-3">
                <Input
                  placeholder="Exam title (e.g. Unit 3 Quiz)"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  required
                />
                <Input
                  placeholder="Venue (e.g. CS Block — Hall 302)"
                  value={examVenue}
                  onChange={(e) => setExamVenue(e.target.value)}
                  required
                />
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="exam-date" className="font-mono text-xs uppercase">
                    EXAM DATE
                  </label>
                  <Input
                    id="exam-date"
                    type="datetime-local"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="max-w-60"
                    required
                  />
                </div>
                {examMsg && <p className="font-mono text-xs text-[#3051A1]">{examMsg}</p>}
                <Button type="submit" disabled={!activeCourse}>
                  SCHEDULE EXAM
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
