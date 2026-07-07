"use client"

import { Draggable } from "@hello-pangea/dnd"
import { GripVertical } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { TaskData } from "./types"

interface TaskCardProps {
  task: TaskData
  index: number
  onClick: () => void
}

const priorityConfig: Record<string, { color: string; label: string }> = {
  low: { color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300", label: "Low" },
  medium: { color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300", label: "Medium" },
  high: { color: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300", label: "High" },
  urgent: { color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300", label: "Urgent" },
}

export function TaskCard({ task, index, onClick }: TaskCardProps) {
  const priority = priorityConfig[task.priority] ?? priorityConfig.medium

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            "bg-card border rounded-lg p-3 cursor-pointer transition-all hover:shadow-md group",
            snapshot.isDragging && "shadow-lg rotate-2 scale-105",
            task.status === "done" && "opacity-75"
          )}
          onClick={onClick}
        >
          <div className="flex items-start gap-2">
            <div
              {...provided.dragHandleProps}
              className="mt-0.5 text-muted-foreground/30 hover:text-muted-foreground transition-colors"
            >
              <GripVertical className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  "text-sm font-medium leading-snug",
                  task.status === "done" && "line-through"
                )}
              >
                {task.title}
              </p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge
                  variant="secondary"
                  className={cn("text-[10px] px-1.5 py-0 font-normal", priority.color)}
                >
                  {priority.label}
                </Badge>
                {task.assignee && (
                  <span className="text-[11px] text-muted-foreground truncate max-w-[100px]">
                    {task.assignee.user.name || task.assignee.user.email}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  )
}
