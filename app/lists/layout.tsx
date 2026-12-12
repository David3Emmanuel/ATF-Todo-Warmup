import { Sidebar } from "@/components/sidebar";
import { getLists } from "@/lib/lists";
import { requireUser } from "@/lib/session";

export default async function ListsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <div className="shell">
      <Sidebar email={user.email} lists={await getLists(user.id)} />
      <main className="content">{children}</main>
    </div>
  );
}
