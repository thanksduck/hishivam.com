/** `active` until it expires (idle or hard cap) or is revoked (sign out, "sign out other sessions"). */
export const sessionStates = ["active", "revoked", "expired"] as const;
export type SessionState = (typeof sessionStates)[number];

export const buildStatuses = ["running", "ok", "failed"] as const;
export type BuildStatus = (typeof buildStatuses)[number];
