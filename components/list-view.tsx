"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Item } from "@/lib/lists";
import { AddForm } from "./add-form";
import { EditForm } from "./edit-form";

export function ListView({
  list,
  items: saved,
}: {
  list: { id: string; name: string };
  items: Item[];
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [renaming, setRenaming] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();

  // Ticks and deletions show at once, and revert if the server refuses them.
  const [items, change] = useOptimistic(
    saved,
    (current, { id, done }: { id: string; done?: boolean }) =>
      done === undefined
        ? current.filter((item) => item.id !== id)
        : current.map((item) => (item.id === id ? { ...item, done } : item)),
  );
  const open = items.filter((item) => !item.done);
  const done = items.filter((item) => item.done);

  function apply(id: string, request: () => Promise<unknown>, done?: boolean) {
    setError(undefined);
    startTransition(async () => {
      change({ id, done });
      try {
        await request();
      } catch (error) {
        setError(errorMessage(error));
      }
      startTransition(() => router.refresh());
    });
  }

  async function removeList() {
    setDeleting(true);
    try {
      await api("DELETE", `/api/lists/${list.id}`);
      router.replace("/lists");
      router.refresh();
    } catch (error) {
      setError(errorMessage(error));
      setDeleting(false);
      dialog.current?.close();
    }
  }

  const row = (item: Item) => {
    const path = `/api/items/${item.id}`;
    return (
      <li key={item.id} className="item" data-done={item.done}>
        {editing === item.id ? (
          <EditForm
            label="Item text"
            value={item.text}
            maxLength={500}
            onClose={() => setEditing(undefined)}
            onSave={async (text) => {
              await api("PATCH", path, { text });
              router.refresh();
            }}
          />
        ) : (
          <>
            <label>
              <input
                type="checkbox"
                checked={item.done}
                onChange={({ target: { checked } }) =>
                  apply(
                    item.id,
                    () => api("PATCH", path, { done: checked }),
                    checked,
                  )
                }
              />
              <span>{item.text}</span>
            </label>
            <button
              className="quiet"
              aria-label={`Edit ${item.text}`}
              onClick={() => setEditing(item.id)}
            >
              Edit
            </button>
            <button
              className="quiet danger"
              aria-label={`Delete ${item.text}`}
              onClick={() => apply(item.id, () => api("DELETE", path))}
            >
              Delete
            </button>
          </>
        )}
      </li>
    );
  };

  return (
    <>
      <Link className="back" href="/lists">
        ← All lists
      </Link>
      <header className="list-header">
        {renaming ? (
          <EditForm
            label="List name"
            value={list.name}
            maxLength={100}
            onClose={() => setRenaming(false)}
            onSave={async (name) => {
              await api("PATCH", `/api/lists/${list.id}`, { name });
              router.refresh();
            }}
          />
        ) : (
          <>
            <h1>{list.name}</h1>
            <button className="quiet" onClick={() => setRenaming(true)}>
              Rename
            </button>
            <button
              className="quiet danger"
              onClick={() => dialog.current?.showModal()}
            >
              Delete list
            </button>
          </>
        )}
      </header>
      <p className="summary" aria-live="polite">
        {items.length === 0
          ? "Nothing here yet. Add your first item below."
          : open.length === 0
            ? "All done."
            : `${open.length} open, ${done.length} done`}
      </p>

      <AddForm
        label="New item"
        placeholder="Add an item"
        button="Add"
        maxLength={500}
        onAdd={async (text) => {
          await api("POST", `/api/lists/${list.id}/items`, { text });
          router.refresh();
        }}
      />
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      {open.length > 0 && <ul className="items">{open.map(row)}</ul>}
      {done.length > 0 && (
        <section>
          <h2>Done</h2>
          <ul className="items">{done.map(row)}</ul>
        </section>
      )}

      <dialog ref={dialog} aria-labelledby="delete-title">
        <h2 id="delete-title">Delete “{list.name}”?</h2>
        <p>
          {items.length > 0 &&
            `Its ${items.length === 1 ? "1 item" : `${items.length} items`} will be deleted too. `}
          This can&rsquo;t be undone.
        </p>
        <div className="dialog-actions">
          <button className="quiet" onClick={() => dialog.current?.close()}>
            Keep list
          </button>
          <button
            className="button destructive"
            disabled={deleting}
            onClick={removeList}
          >
            {deleting ? "Deleting…" : "Delete list"}
          </button>
        </div>
      </dialog>
    </>
  );
}
