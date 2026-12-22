"use server"; // these functions run only on the server

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; success?: string };

export async function logIn(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Supabase is not set up. Add your keys to .env.local." };

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // Same message for a wrong email or password, so accounts cannot be guessed.
  if (error) return { error: "Could not log in. Check your email and password." };

  redirect("/dashboard");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
