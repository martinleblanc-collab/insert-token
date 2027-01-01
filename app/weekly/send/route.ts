import { runWeekly } from "@/lib/weekly";

export const maxDuration = 300;
/** Private: vercel.json gives it a schedule and no public address, so only Vercel's scheduler can call it. */
export async function POST(req: Request) {
  if (req.headers.get("ce-type") !== "com.vercel.schedule.v1beta") return new Response(null, { status: 400 });
  console.log("weekly email:", await runWeekly());
  return new Response(null, { status: 200 });
}
