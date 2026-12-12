"use client";

import { useId, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";

export function AddForm({
  label,
  placeholder,
  button,
  maxLength,
  onAdd,
}: {
  label: string;
  placeholder: string;
  button: string;
  maxLength: number;
  onAdd: (text: string) => Promise<void>;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const field = input.current;
    if (!field || busy) return;
    field.focus();
    const text = field.value.trim();
    if (!text) return setError("Type something first.");

    setError(undefined);
    setBusy(true);
    try {
      await onAdd(text);
      field.value = "";
    } catch (error) {
      setError(errorMessage(error));
    }
    setBusy(false);
  }

  return (
    <form className="add" onSubmit={submit}>
      <input
        ref={input}
        aria-label={label}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? id : undefined}
      />
      <button className="button" disabled={busy}>
        {button}
      </button>
      {error && (
        <p className="field-error" id={id} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
