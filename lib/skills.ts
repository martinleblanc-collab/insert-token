import "server-only";
import { cache } from "react";
import { SKILLS } from "@/content/skills";
import { listItems, updateItem } from "./store";

export type Skill = {
  slug: string; title: string; summary: string;
  /** The instructions, without the header. Shown and shared as plain text. */
  body: string;
  by: string; byName: string; created: number;
  /** Members' skills are listed once a moderator has read them. */
  live: boolean;
};

export const allSkills = cache(async () => [...SKILLS, ...(await listItems<Skill>("skills")).sort((a, b) => b.created - a.created)]);
/** The file format AI apps expect: a short header, then the instructions. */
export const skillFile = (s: Skill) => `---\nname: ${s.slug}\ndescription: ${JSON.stringify(s.summary)}\n---\n\n# ${s.title}\n\n${s.body}\n`;
export async function dropSkills(handle: string) {
  for (const s of await listItems<Skill>("skills")) if (s.by === handle) await updateItem<Skill>("skills", s.slug, () => null);
}
