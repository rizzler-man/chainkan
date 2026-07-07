"use server"

import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { getVisibleMemberIds } from "@/lib/visibility"
import { can, isInSubtree } from "@/lib/permissions"

export async function getTasksAction(workspaceId: string) {
  const session = await auth()
  if (!session?.user?.id) return []

  const { ids, role, memberId } = await getVisibleMemberIds(
    workspaceId,
    session.user.id
  )

  const tasks = await prisma.task.findMany({
    where: {
      workspaceId,
      assigneeId: { in: ids },
    },
    include: {
      assignee: {
        include: { user: { select: { name: true, email: true } } },
      },
      reporter: {
        include: { user: { select: { name: true, email: true } } },
      },
    },
    orderBy: [{ status: "asc" }, { position: "asc" }],
  })

  return tasks
}

export async function createTaskAction(workspaceId: string, formData: FormData) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const title = formData.get("title") as string
  const description = formData.get("description") as string
  const assigneeId = formData.get("assigneeId") as string
  const priority = formData.get("priority") as string

  if (!title) return { error: "Title is required" }

  const { memberId, role } = await getVisibleMemberIds(
    workspaceId,
    session.user.id
  )
  if (!memberId) return { error: "Not a member" }

  // If assignee is set, verify actor can assign to them
  if (assigneeId && role !== "owner" && role !== "admin") {
    const allowed = await isInSubtree(memberId, assigneeId)
    if (!allowed) return { error: "Cannot assign task to this user" }
  }

  // Get max position for the todo column
  const maxPos = await prisma.task.aggregate({
    where: { workspaceId, status: "todo" },
    _max: { position: true },
  })

  const task = await prisma.task.create({
    data: {
      workspaceId,
      title,
      description: description || null,
      assigneeId: assigneeId || null,
      reporterId: memberId,
      priority: priority || "medium",
      status: "todo",
      position: (maxPos._max.position ?? -1) + 1000,
    },
  })

  revalidatePath(`/workspace/${workspaceId}`)
  return { success: true, task }
}

export async function updateTaskAction(
  workspaceId: string,
  taskId: string,
  formData: FormData
) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const title = formData.get("title") as string
  const description = formData.get("description") as string
  const priority = formData.get("priority") as string
  const status = formData.get("status") as string

  const data: any = {}
  if (title) data.title = title
  if (description !== null) data.description = description
  if (priority) data.priority = priority
  if (status) data.status = status

  await prisma.task.update({
    where: { id: taskId, workspaceId },
    data,
  })

  revalidatePath(`/workspace/${workspaceId}`)
  return { success: true }
}

export async function deleteTaskAction(workspaceId: string, taskId: string) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  const task = await prisma.task.findUnique({ where: { id: taskId } })
  if (!task) return { error: "Task not found" }

  await prisma.task.delete({ where: { id: taskId } })
  revalidatePath(`/workspace/${workspaceId}`)
  return { success: true }
}

export async function moveTaskAction(
  workspaceId: string,
  taskId: string,
  newStatus: string,
  newPosition: number,
  prevPosition?: number,
  nextPosition?: number
) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Not authenticated" }

  // Calculate new position using fractional indexing
  let position: number
  if (prevPosition !== undefined && nextPosition !== undefined) {
    position = (prevPosition + nextPosition) / 2
  } else if (nextPosition !== undefined) {
    position = nextPosition / 2
  } else if (prevPosition !== undefined) {
    position = prevPosition + 1000
  } else {
    position = newPosition
  }

  await prisma.task.update({
    where: { id: taskId, workspaceId },
    data: { status: newStatus, position },
  })

  revalidatePath(`/workspace/${workspaceId}`)
  return { success: true }
}
