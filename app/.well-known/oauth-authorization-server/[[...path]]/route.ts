import { OPEN, originOf, serverInfo } from "@/lib/oauth";

export const GET = (req: Request) => Response.json(serverInfo(originOf(req.headers)), { headers: OPEN });
export const OPTIONS = () => new Response(null, { status: 204, headers: OPEN });
