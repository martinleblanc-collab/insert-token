import { OPEN, registerClient } from "@/lib/oauth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const client = body && typeof body === "object" ? registerClient(body) : null;
  if (!client) return Response.json({ error: "invalid_redirect_uri", error_description: "Send 1 to 5 https or loopback redirect_uris." }, { status: 400, headers: OPEN });
  return Response.json(
    { ...client, client_id_issued_at: Math.floor(Date.now() / 1000), token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] },
    { status: 201, headers: { ...OPEN, "Cache-Control": "no-store" } },
  );
}
export const OPTIONS = () => new Response(null, { status: 204, headers: OPEN });
