import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (await getUser()) redirect("/lists");
  return <main className="auth">{children}</main>;
}
