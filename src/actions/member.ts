"use server"

import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { getVisibleMemberIds } from "@/lib/visibility"

export async function inviteMemberAction(workspaceId: string, formData: FormData) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const email = formData.get("email") as string
  const role = (formData.get("role") as string) || "member"
  const parentMemberId = formData.get("parentMemberId") as string

  if (!email) return { error: "Email is required" }

  // Check permission
  const actor = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
  })
  if (!actor || (actor.role !== "owner" && actor.role !== "admin")) {
    return { error: "Not authorized to invite members" }
  }

  // Find or create user
  let user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    user = await prisma.user.create({
      data: { email, name: email.split("@")[0] },
    })
  }

  // Check not already a member
  const existing = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: user.id } },
  })
  if (existing) return { error: "User is already a member" }

  await prisma.$transaction(async (tx) => {
    const newMember = await tx.workspaceMember.create({
      data: {
        workspaceId,
        userId: user!.id,
        role,
      },
    })

    // Insert closure table rows
    // Self-reference
    await tx.memberAncestry.create({
      data: {
        ancestorId: newMember.id,
        descendantId: newMember.id,
        depth: 0,
      },
    })

    // If parent is specified, insert ancestry chain
    if (parentMemberId) {
      const parentAncestors = await tx.memberAncestry.findMany({
        where: { descendantId: parentMemberId },
      })

      for (const row of parentAncestors) {
        await tx.memberAncestry.create({
          data: {
            ancestorId: row.ancestorId,
            descendantId: newMember.id,
            depth: row.depth + 1,
          },
        })
      }
    }
  })

  revalidatePath(`/workspace/${workspaceId}/members`)
  return { success: true }
}

export async function removeMemberAction(workspaceId: string, memberId: string) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const actor = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
  })
  if (!actor || (actor.role !== "owner" && actor.role !== "admin")) {
    return { error: "Not authorized" }
  }

  await prisma.workspaceMember.delete({ where: { id: memberId } })
  revalidatePath(`/workspace/${workspaceId}/members`)
  return { success: true }
}

export async function setParentAction(
  workspaceId: string,
  memberId: string,
  newParentId: string
) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const actor = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
  })
  if (!actor || actor.role === "member") {
    return { error: "Not authorized" }
  }

  await prisma.$transaction(async (tx) => {
    // Remove existing ancestry rows for this member (not the self-reference)
    await tx.memberAncestry.deleteMany({
      where: {
        descendantId: memberId,
        depth: { gt: 0 },
      },
    })

    // Insert new ancestry chain from new parent
    const parentAncestors = await tx.memberAncestry.findMany({
      where: { descendantId: newParentId },
    })

    for (const row of parentAncestors) {
      await tx.memberAncestry.create({
        data: {
          ancestorId: row.ancestorId,
          descendantId: memberId,
          depth: row.depth + 1,
        },
      })
    }
  })

  revalidatePath(`/workspace/${workspaceId}/members`)
  return { success: true }
}

export async function getMembersAction(workspaceId: string) {
  const session = await auth()
  if (!session?.user?.id) return []

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: { user: true },
  })

  return members.map((m) => ({
    id: m.id,
    userId: m.userId,
    name: m.user.name || m.user.email,
    email: m.user.email,
    role: m.role,
    joinedAt: m.joinedAt,
  }))
}

export async function getOrgTreeAction(workspaceId: string) {
  const session = await auth()
  if (!session?.user?.id) return null

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: { user: true },
  })

  const ancestry = await prisma.memberAncestry.findMany({
    where: {
      ancestorId: { in: members.map((m) => m.id) },
      depth: { gt: 0 },
    },
  })

  // Build tree: find roots (members who have no parent, only self-reference)
  const hasParent = new Set(ancestry.map((a) => a.descendantId))
  const roots = members.filter((m) => !hasParent.has(m.id) || m.role === "owner")

  function buildSubtree(memberId: string): any {
    const member = members.find((m) => m.id === memberId)
    if (!member) return null

    const children = members
      .filter((m) => {
        const link = ancestry.find(
          (a) => a.descendantId === m.id && a.depth === 1 && a.ancestorId === memberId
        )
        return !!link
      })
      .map((m) => buildSubtree(m.id))
      .filter(Boolean)

    return {
      id: member.id,
      name: member.user.name || member.user.email,
      email: member.user.email,
      role: member.role,
      children,
    }
  }

  return roots.map((r) => buildSubtree(r.id)).filter(Boolean)
}
