"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import type { FormState } from "@/features/auth/actions";
import { shrinkImage } from "./resize";

// Submits a form without clearing it on errors, and shrinks any chosen photos first.
export function useKeptForm(serverAction: (state: FormState, data: FormData) => Promise<FormState>, clearOnSuccess = false) {
  const [state, dispatch, pending] = useActionState(serverAction, {});
  const [photoError, setPhotoError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success && clearOnSuccess) ref.current?.reset();
  }, [state, clearOnSuccess]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPhotoError("");
    setPreparing(true);
    try {
      for (const [key, value] of [...data.entries()]) {
        if (value instanceof File && value.size > 0) data.set(key, await shrinkImage(value));
      }
    } catch {
      setPhotoError("That photo could not be read. Try a JPG or PNG.");
      return;
    } finally {
      setPreparing(false);
    }
    startTransition(() => dispatch(data));
  }

  const busy = pending || preparing;
  return { ref, onSubmit, busy, error: photoError || state.error, success: busy ? undefined : state.success };
}
