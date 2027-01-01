import { handleSchedule } from "@vercel/schedules";
import { runWeekly } from "@/lib/weekly";

export const maxDuration = 300;
/** Private: vercel.json gives it a schedule and no public address. */
export const POST = handleSchedule(async () => { console.log("weekly email:", await runWeekly()); });
