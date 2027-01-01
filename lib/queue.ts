// What waits for a moderator, and what the team has decided.
import "server-only";
import { cache } from "react";
import { getHeld } from "./fair";
import { allGames, type Report } from "./games";
import { allSkills } from "./skills";
import { teamSaw } from "./team";
import { getDoc, updateDoc } from "./store";

export type Decision = { at: number; by: string; what: string; slug?: string; title: string };

export const gamesToReview = cache(async () => (await allGames()).filter((g) => g.hidden && g.review?.state === "waiting").sort((a, b) => a.review!.at - b.review!.at));
export async function queueCount() {
  const [games, held, reports, skills] = await Promise.all([gamesToReview(), getHeld(), getDoc<Report[]>("reports"), allSkills()]);
  return games.length + held.filter((h) => !h.ok).length + (reports?.length ?? 0) + skills.filter((s) => !s.live).length;
}
export const getDecisions = async () => (await getDoc<Decision[]>("decisions")) ?? [];
export const logDecision = async (d: Omit<Decision, "at">) => { await teamSaw(); return updateDoc<Decision[]>("decisions", (all) => [{ ...d, at: Date.now() }, ...(all ?? [])].slice(0, 200)); };
