"use client"

import { useEffect, useState, useCallback } from "react"
import { DragDropContext, DropResult } from "@hello-pangea/dnd"
import { KanbanColumn } from "./column"
import { CreateTaskDialog } from "./create-task-dialog"
import { TaskDetailSheet } from "./task-detail-sheet"
import { getTasksAction, moveTaskAction } from "@/actions/task"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import type { TaskData } from "./types"

interface KanbanBoardProps {
  workspaceId: string
}

const columns = [
  { id: "todo", title: "To Do" },
  { id: "in_progress", title: "In Progress" },
  { id: "done", title: "Done" },
]

export function KanbanBoard({ workspaceId }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<TaskData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const loadTasks = useCallback(async () => {
    const result = await getTasksAction(workspaceId)
    setTasks(result as unknown as TaskData[])
    setLoading(false)
  }, [workspaceId])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  async function handleDragEnd(result: DropResult) {
    if (!result.destination) return

    const { source, destination, draggableId } = result
    const sourceCol = source.droppableId
    const destCol = destination.droppableId

    // Optimistic update
    setTasks((prev) => {
      const updated = prev.map((t) => {
        if (t.id === draggableId) {
          return { ...t, status: destCol }
        }
        return t
      })
      return updated
    })

    const result2 = await moveTaskAction(
      workspaceId,
      draggableId,
      destCol,
      destination.index,
      source.index,
      destination.index
    )

    if (result2.error) {
      toast.error(result2.error)
      loadTasks() // reload on error
    }
  }

  function handleTaskClick(task: TaskData) {
    setSelectedTask(task)
    setSheetOpen(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Kanban Board</h2>
        <CreateTaskDialog workspaceId={workspaceId} />
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {columns.map((col) => (
            <KanbanColumn
              key={col.id}
              id={col.id}
              title={col.title}
              tasks={tasks
                .filter((t) => t.status === col.id)
                .sort((a, b) => a.position - b.position)}
              onTaskClick={handleTaskClick}
            />
          ))}
        </div>
      </DragDropContext>

      <TaskDetailSheet
        task={selectedTask}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        workspaceId={workspaceId}
      />
    </div>
  )
}
