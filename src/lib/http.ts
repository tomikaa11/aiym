import { noStore, ownerKey, requireViewer, type Viewer } from "./auth";

type Ok = { error: null; owner: string; identity: Viewer };
type Err = { error: Response; owner?: undefined; identity?: undefined };

export async function withUser(request: Request): Promise<Ok | Err> {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return { error: identity };
  return { owner: ownerKey(identity), identity, error: null };
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: noStore });
}

export function fail(message: string, status = 400) {
  return json({ error: message }, status);
}
