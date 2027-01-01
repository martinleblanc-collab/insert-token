// Tells admins and moderators by email that something waits for them. One email, and then no more until
// someone on the team has looked, or a day has passed. So ten new games in an hour are one email.
import "server-only";
import { after } from "next/server";
import type { User } from "./auth";
import { alert, emailOn } from "./email";
import { SITE } from "./site";
import { listDocs, updateDoc } from "./store";

type Told = { sent?: number; seen?: number };
const KEY = "teammail", DAY = 864e5;

/** `line` says what came in, without words from private messages or reports. `by` already knows, so they get no email. */
export function tellTeam(line: string, by?: string) {
  if (!emailOn()) return;
  after(async () => {
    try {
      let first = false;
      await updateDoc<Told>(KEY, (cur) => {
        const sent = cur?.sent ?? 0, now = Date.now();
        first = !sent || (cur?.seen ?? 0) > sent || now - sent > DAY;
        return first ? { ...cur, sent: now } : cur ?? {};
      });
      if (!first) return;
      const team = (await listDocs<User>("users/")).map((d) => d.value).filter((u) => (u.admin || u.mod) && !u.banned && u.handle !== by);
      for (const u of team) await alert(u.handle, "team", { subject: `Something needs a moderator on ${SITE.name}`, lines: [line, "You won't get another email like this until someone has opened the moderation page, or for a day."], button: ["Open the moderation page", "/admin"] });
    } catch (e) { console.error("email team", e); }
  });
}
/** Someone on the team is looking, so the next new thing gets an email again. */
export const teamSaw = () => updateDoc<Told>(KEY, (cur) => ({ ...cur, seen: Date.now() })).catch((e) => console.error("team", e));
