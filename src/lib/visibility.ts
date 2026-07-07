import { prisma } from "./db"

export async function getVisibleMemberIds(
  workspaceId: string,
  userId: string
): Promise<{ ids: string[]; role: string; memberId: string | null }> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  })

  if (!member) return { ids: [], role: "", memberId: null }

  // Owner/Admin: see all members
  if (member.role === "owner" || member.role === "admin") {
    const all = await prisma.workspaceMember.findMany({
      where: { workspaceId },
      select: { id: true },
    })
    return {
      ids: all.map((m) => m.id),
      role: member.role,
      memberId: member.id,
    }
  }

  // Everyone else: self + descendants via closure table
  const rows = await prisma.memberAncestry.findMany({
    where: { ancestorId: member.id },
    select: { descendantId: true },
  })

  return {
    ids: rows.map((r) => r.descendantId),
    role: member.role,
    memberId: member.id,
  }
}
