import { found, readBody, readText, userRoute } from "@/lib/http";
import { deleteList, renameList } from "@/lib/lists";

export const PATCH = userRoute(async (user, request, id) => {
  const { name } = await readBody(request);
  return found(
    await renameList(user.id, id, readText(name, "name", "a list name", 100)),
  );
});

export const DELETE = userRoute(async (user, _request, id) =>
  found(await deleteList(user.id, id)),
);
