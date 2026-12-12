import "server-only";
import { query } from "./db";

// Every function takes the user's id and checks ownership inside the SQL, so
// another user's row behaves exactly like a row that does not exist.

export type List = { id: string; name: string; open: number; total: number };
export type Item = { id: string; text: string; done: boolean };

export const getLists = (userId: string) =>
  query<List>(
    `SELECT l.id, l.name,
            count(i.id) FILTER (WHERE NOT i.done)::int AS open,
            count(i.id)::int AS total
     FROM lists l LEFT JOIN items i ON i.list_id = l.id
     WHERE l.user_id = $1
     GROUP BY l.id ORDER BY l.created_at, l.id`,
    [userId],
  );

export async function getList(userId: string, id: string) {
  const [list] = await query<{ id: string; name: string }>(
    "SELECT id, name FROM lists WHERE id = $1 AND user_id = $2",
    [id, userId],
  );
  return list;
}

export async function createList(userId: string, name: string) {
  const [list] = await query<{ id: string; name: string }>(
    "INSERT INTO lists (user_id, name) VALUES ($1, $2) RETURNING id, name",
    [userId, name],
  );
  return list;
}

export async function renameList(userId: string, id: string, name: string) {
  const [list] = await query<{ id: string; name: string }>(
    `UPDATE lists SET name = $3 WHERE id = $1 AND user_id = $2
     RETURNING id, name`,
    [id, userId, name],
  );
  return list;
}

export async function deleteList(userId: string, id: string) {
  const [list] = await query<{ id: string }>(
    "DELETE FROM lists WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, userId],
  );
  return list;
}

export const getItems = (userId: string, listId: string) =>
  query<Item>(
    `SELECT i.id, i.text, i.done
     FROM items i JOIN lists l ON l.id = i.list_id
     WHERE i.list_id = $1 AND l.user_id = $2
     ORDER BY i.done, i.created_at, i.id`,
    [listId, userId],
  );

export async function createItem(userId: string, listId: string, text: string) {
  const [item] = await query<Item>(
    `INSERT INTO items (list_id, text)
     SELECT id, $3 FROM lists WHERE id = $1 AND user_id = $2
     RETURNING id, text, done`,
    [listId, userId, text],
  );
  return item;
}

export async function updateItem(
  userId: string,
  id: string,
  changes: { text?: string; done?: boolean },
) {
  const [item] = await query<Item>(
    `UPDATE items i
     SET text = COALESCE($3::text, i.text), done = COALESCE($4::boolean, i.done)
     FROM lists l
     WHERE i.id = $1 AND l.id = i.list_id AND l.user_id = $2
     RETURNING i.id, i.text, i.done`,
    [id, userId, changes.text ?? null, changes.done ?? null],
  );
  return item;
}

export async function deleteItem(userId: string, id: string) {
  const [item] = await query<{ id: string }>(
    `DELETE FROM items i USING lists l
     WHERE i.id = $1 AND l.id = i.list_id AND l.user_id = $2
     RETURNING i.id`,
    [id, userId],
  );
  return item;
}
