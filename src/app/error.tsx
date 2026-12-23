"use client"; // error screens must run in the browser

import { useEffect } from "react";

// Shown when a page fails to load, for example if the database cannot be reached.
export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="room">
    <main className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="font-serif text-4xl">Something went wrong</h1>
      <p className="mt-2">Check your internet connection and try again. If you are ordering, you can also tell the staff.</p>
      <button type="button" onClick={() => retry()} className="button-primary mt-6">Try again</button>
    </main>
    </div>
  );
}
