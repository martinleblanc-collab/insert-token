import { announcePicks } from "@/lib/staff";
import { cleanUp } from "@/lib/store";

/** Every morning. Private: vercel.json gives it a schedule and no public address, so only Vercel's scheduler can call it. */
export async function POST(req: Request) {
  if (req.headers.get("ce-type") !== "com.vercel.schedule.v1beta") return new Response(null, { status: 400 });
  console.log("daily:", await announcePicks(), "expired:", await cleanUp());
  return new Response(null, { status: 200 });
}
