"use server";
import { member } from "@/lib/action-kit";
import { openUpload } from "@/lib/incoming";
import { UserError } from "@/lib/store";

/** The submit form asks for this when a file is too big to send with the form itself. */
export async function startUpload(name: string, size: number): Promise<{ id?: string; url?: string; error?: string }> {
  try {
    return await openUpload(await member(), String(name).slice(0, 200), Number(size) || 0);
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("upload", e);
    return { error: "The upload couldn't start. Try again in a moment." };
  }
}
