import { found, HttpError, readBody, readText, userRoute } from "@/lib/http";
import { deleteItem, updateItem } from "@/lib/lists";

export const PATCH = userRoute(async (user, request, id) => {
  const body = await readBody(request);
  const changes: { text?: string; done?: boolean } = {};
  if (body.text !== undefined) {
    changes.text = readText(body.text, "text", "an item", 500);
  }
  if (body.done !== undefined) {
    if (typeof body.done !== "boolean") {
      throw new HttpError(400, "done must be true or false.", "done");
    }
    changes.done = body.done;
  }
  return found(await updateItem(user.id, id, changes));
});

export const DELETE = userRoute(async (user, _request, id) =>
  found(await deleteItem(user.id, id)),
);
