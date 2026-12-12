import { found, readBody, readText, userRoute } from "@/lib/http";
import { createItem, getItems, getList } from "@/lib/lists";

export const GET = userRoute(async (user, _request, id) => {
  found(await getList(user.id, id));
  return getItems(user.id, id);
});

export const POST = userRoute(async (user, request, id) => {
  const { text } = await readBody(request);
  return found(
    await createItem(user.id, id, readText(text, "text", "an item", 500)),
  );
});
