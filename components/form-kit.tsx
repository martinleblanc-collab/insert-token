"use client";
import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/action-kit";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

/** Keeps what people typed when the server returns an error, which React's form actions would clear. */
export function useForm(action: Action) {
  const [state, run, pending] = useActionState(action, {});
  const [local, setLocal] = useState("");
  const onSubmit = (e: FormEvent<HTMLFormElement>, prepare?: (f: FormData) => Promise<string | void>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLocal("");
    void (async () => {
      const problem = await prepare?.(form);
      if (problem) return setLocal(problem);
      startTransition(() => run(form));
    })();
  };
  return { state, pending, onSubmit, error: local || state.error, fail: setLocal };
}
export const Message = ({ error, ok }: { error?: string; ok?: string }) => (
  <div aria-live="polite">{error ? <p className="note note-bad">{error}</p> : ok ? <p className="note note-good">{ok}</p> : null}</div>
);
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{hint && <span className="hint">{hint}</span>}{children}</label>;
}


/* ---------- Pictures ---------- */

/** Replaces the picked image in the form with a small, cropped copy. Returns a message if it can't be read. */
export async function cropImage(form: FormData, key: string, w: number, h: number) {
  const f = form.get(key);
  form.delete(key);
  if (!(f instanceof File) || !f.size) return;
  try { form.set(key, await shrink(f, w, h), "image.jpg"); } catch { return "That image couldn't be read. Try a JPG or PNG."; }
}
export async function shrink(file: File, w: number, h: number): Promise<Blob> {
  const img = await createImageBitmap(file);
  const s = Math.max(w / img.width, h / img.height);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), "image/jpeg", 0.85));
}
