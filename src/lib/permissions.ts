import { prisma } from "./db"

export type Permission =
  | "workspace:delete"
  | "workspace:manage_members"
  | "workspace:restructure_org"
  | "task:delete_any"
  | "task:assign_any"
  | "task:assign_subtree"
  | "task:move_subtree"
  | "task:delete_subtree"
  | "task:edit_subtree"

const permissionMap: Record<string, Permission[]> = {
  owner: [
    "workspace:delete",
    "workspace:manage_members",
    "workspace:restructure_org",
    "task:delete_any",
    "task:assign_any",
    "task:assign_subtree",
    "task:move_subtree",
    "task:delete_subtree",
    "task:edit_subtree",
  ],
  admin: [
    "workspace:manage_members",
    "workspace:restructure_org",
    "task:delete_any",
    "task:assign_any",
    "task:assign_subtree",
    "task:move_subtree",
    "task:delete_subtree",
    "task:edit_subtree",
  ],
  member: [
    "task:assign_subtree",
    "task:move_subtree",
    "task:delete_subtree",
    "task:edit_subtree",
  ],
}

export function can(
  actorRole: string,
  permission: Permission,
  hasReports: boolean = false
): boolean {
  const permissions = permissionMap[actorRole] ?? []
  if (permissions.includes(permission)) return true

  // Members without reports can't do subtree operations
  if (actorRole === "member" && !hasReports) {
    const memberOnlyPermissions: Permission[] = [
      "task:assign_subtree",
      "task:move_subtree",
      "task:delete_subtree",
      "task:edit_subtree",
    ]
    if (memberOnlyPermissions.includes(permission)) return false
  }

  return false
}

export async function isInSubtree(
  actorMemberId: string,
  targetMemberId: string
): Promise<boolean> {
  const row = await prisma.memberAncestry.findUnique({
    where: {
      ancestorId_descendantId: {
        ancestorId: actorMemberId,
        descendantId: targetMemberId,
      },
    },
  })
  return row !== null
}

export async function hasReports(memberId: string): Promise<boolean> {
  const count = await prisma.memberAncestry.count({
    where: {
      ancestorId: memberId,
      depth: { gt: 0 },
    },
  })
  return count > 0
}
