import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/supabase/env";

export const BUCKET = "menu-images";
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const imageUrl = (path: string) => `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`;

// Returns { path: null } when no file was chosen. Storage rules also check who is uploading.
export async function uploadImage(supabase: SupabaseClient, restaurantId: string, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return { path: null };
  const extension = extensions[file.type];
  if (!extension) return { error: "Use a JPG, PNG or WebP photo." };
  if (file.size > 1_000_000) return { error: "That photo is too large." };

  const path = `${restaurantId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  return error ? { error: "Could not upload the photo." } : { path };
}

export async function removeImage(supabase: SupabaseClient, path: string | null | undefined) {
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}
