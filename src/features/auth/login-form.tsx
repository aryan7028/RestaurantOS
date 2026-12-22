"use client";

import { useActionState } from "react";
import { logIn } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(logIn, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block font-semibold">
        Email
        <input name="email" type="email" autoComplete="email" required className="field" />
      </label>
      <label className="block font-semibold">
        Password
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      {state.error && <p role="alert" className="text-alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="button-primary w-full">
        {pending ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
