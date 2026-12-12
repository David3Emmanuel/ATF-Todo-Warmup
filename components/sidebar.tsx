"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { List } from "@/lib/lists";
import { AddForm } from "./add-form";

export function Sidebar({ email, lists }: { email: string; lists: List[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [error, setError] = useState<string>();

  async function logOut() {
    try {
      await api("POST", "/api/auth/logout");
      window.location.assign("/login");
    } catch (error) {
      setError(errorMessage(error));
    }
  }

  return (
    <aside className="sidebar" data-index={pathname === "/lists"}>
      <p className="brand">Tick</p>
      <AddForm
        label="New list"
        placeholder="New list, e.g. Groceries"
        button="Create"
        maxLength={100}
        onAdd={async (name) => {
          const list = await api<{ id: string }>("POST", "/api/lists", {
            name,
          });
          router.push(`/lists/${list.id}`);
          router.refresh();
        }}
      />
      <nav aria-label="Your lists">
        <ul>
          {lists.map((list) => {
            const href = `/lists/${list.id}`;
            return (
              <li key={list.id}>
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                >
                  <span className="list-name">{list.name}</span>
                  <span className="count">{list.open} open</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="account">
        <span title={email}>{email}</span>
        <button className="quiet" onClick={logOut}>
          Log out
        </button>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </aside>
  );
}
