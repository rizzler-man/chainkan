"use server"

import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import bcrypt from "bcryptjs"

export async function signupAction(formData: FormData) {
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const name = formData.get("name") as string

  if (!email || !password || !name) {
    return { error: "All fields are required" }
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return { error: "Email already in use" }
  }

  const passwordHash = await bcrypt.hash(password, 8)

  await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      emailVerified: new Date(),
    },
  })

  redirect("/signin")
}

export async function createWorkspaceAction(formData: FormData) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const name = formData.get("name") as string
  if (!name) return { error: "Workspace name is required" }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

  const workspace = await prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.create({
      data: { name, slug },
    })

    const member = await tx.workspaceMember.create({
      data: {
        workspaceId: ws.id,
        userId: session.user.id,
        role: "owner",
      },
    })

    // Self-reference for closure table
    await tx.memberAncestry.create({
      data: {
        ancestorId: member.id,
        descendantId: member.id,
        depth: 0,
      },
    })

    return ws
  })

  revalidatePath("/workspace/" + workspace.id)
  return { success: true, workspaceId: workspace.id }
}

export async function getWorkspacesAction() {
  const session = await auth()
  if (!session?.user?.id) return []

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: session.user.id },
    include: { workspace: true },
  })

  return memberships.map((m) => m.workspace)
}
