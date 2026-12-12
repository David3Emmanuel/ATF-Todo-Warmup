"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";

/** Inline editor used for both list names and item text. */
export function EditForm({
  label,
  value,
  maxLength,
  onSave,
  onClose,
}: {
  label: string;
  value: string;
  maxLength: number;
  onSave: (text: string) => Promise<void>;
  onClose: () => void;
}) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const next = text.trim();
    if (!next) return setError("This can't be empty.");
    if (next === value) return onClose();
    setBusy(true);
    try {
      await onSave(next);
      onClose();
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <form className="edit" onSubmit={submit}>
      <input
        autoFocus
        aria-label={label}
        value={text}
        maxLength={maxLength}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onClose()}
      />
      <button className="button" disabled={busy}>
        Save
      </button>
      <button type="button" className="quiet" onClick={onClose}>
        Cancel
      </button>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
