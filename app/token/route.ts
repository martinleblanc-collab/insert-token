import { exchange, OPEN, originOf } from "@/lib/oauth";

export async function POST(req: Request) {
  const result = await exchange(new URLSearchParams(await req.text()), originOf(req.headers));
  return Response.json(result, { status: "error" in result ? 400 : 200, headers: { ...OPEN, "Cache-Control": "no-store" } });
}
export const OPTIONS = () => new Response(null, { status: 204, headers: OPEN });
