import type { UserRole } from "@/db/schema";

export const PERMISSIONS = [
  "messages:read",
  "messages:write",
  "messages:delete",
  "meetings:read",
  "meetings:write",
  "availability:manage",
  "users:manage",
  "integrations:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Role → permission matrix. The single source of truth for authorization:
 * pages, server actions and the UI all consult it through `can()`.
 */
const MATRIX: Record<UserRole, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: [
    "messages:read",
    "messages:write",
    "meetings:read",
    "meetings:write",
    "availability:manage",
  ],
  viewer: ["messages:read", "meetings:read"],
};

export function can(role: UserRole, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  owner: "Full access, including users and integrations",
  admin: "Manage messages, meetings and availability",
  viewer: "Read-only access to messages and meetings",
};
