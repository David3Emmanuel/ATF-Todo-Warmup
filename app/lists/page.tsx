import type { Metadata } from "next";
import { getLists } from "@/lib/lists";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your lists" };

export default async function ListsPage() {
  const user = await requireUser();
  const lists = await getLists(user.id);
  return (
    <div className="empty">
      <h1>{lists.length ? "Pick a list" : "Make your first list"}</h1>
      <p>
        {lists.length
          ? "Choose one of your lists to see what's on it."
          : "Name it in the “New list” box, then add the things you need to do."}
      </p>
    </div>
  );
}
