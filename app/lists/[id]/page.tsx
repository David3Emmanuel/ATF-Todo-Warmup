import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListView } from "@/components/list-view";
import { isId } from "@/lib/http";
import { getItems, getList } from "@/lib/lists";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "List" };

export default async function ListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const list = isId(id) ? await getList(user.id, id) : undefined;
  if (!list) notFound();
  return <ListView key={id} list={list} items={await getItems(user.id, id)} />;
}
