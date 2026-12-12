import { readBody, readText, userRoute } from "@/lib/http";
import { createList, getLists } from "@/lib/lists";

export const GET = userRoute((user) => getLists(user.id));

export const POST = userRoute(async (user, request) => {
  const { name } = await readBody(request);
  return createList(user.id, readText(name, "name", "a list name", 100));
});
