import { headers } from "next/headers";
import { getIdentity, requireIdentity } from "../../cursor/identity.js";

export type Viewer = {
  verified: true;
  sub: string;
  email: string;
  name: string;
  kind: string;
  appVisibility?: string;
  stage?: string;
  simulated?: boolean;
  ownerUserId?: number;
};

export async function optionalViewer(request: Request) {
  return getIdentity(request);
}

export async function currentViewer() {
  return getIdentity(await headers());
}

export async function requireViewer(request: Request) {
  return requireIdentity(request);
}

export function ownerKey(identity: { sub: string; stage?: string }) {
  const stage = identity.stage === "preview" ? "preview" : "production";
  return `${identity.sub}:${stage}`;
}

export function displayName(identity: {
  verified?: boolean;
  name?: string;
  email?: string;
  kind?: string;
}) {
  if (identity.kind === "key") return identity.name || "API kulcs";
  return identity.name || identity.email || "Sportoló";
}

export const noStore = { "cache-control": "private, no-store" };
