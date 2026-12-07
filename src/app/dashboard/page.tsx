import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function DashboardIndexPage() {
  const session = await auth();
  const role = session?.user?.role;

  if (role === "FACULTY") redirect("/dashboard/faculty");
  if (role === "ADMIN") redirect("/dashboard/admin");
  if (role === "STUDENT") redirect("/dashboard/student");

  redirect("/login");
}
