"use client"

import { Droppable } from "@hello-pangea/dnd"
import { TaskCard } from "./task-card"
import { cn } from "@/lib/utils"
import type { TaskData } from "./types"

interface KanbanColumnProps {
  id: string
  title: string
  tasks: TaskData[]
  onTaskClick: (task: TaskData) => void
}

const columnColors: Record<string, string> = {
  todo: "border-t-blue-500",
  in_progress: "border-t-amber-500",
  done: "border-t-green-500",
}

export function KanbanColumn({ id, title, tasks, onTaskClick }: KanbanColumnProps) {
  return (
    <div
      className={cn(
        "flex flex-col bg-muted/30 rounded-lg border-t-2 min-w-[280px] w-[320px] flex-shrink-0",
        columnColors[id] ?? "border-t-gray-400"
      )}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <h3 className="font-semibold text-sm">{title}</h3>
        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>

      <Droppable droppableId={id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              "flex-1 px-3 pb-3 space-y-2 min-h-[200px] transition-colors",
              snapshot.isDraggingOver && "bg-accent/30 rounded-b-lg"
            )}
          >
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                onClick={() => onTaskClick(task)}
              />
            ))}
            {provided.placeholder}
            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex items-center justify-center h-24 text-xs text-muted-foreground border-2 border-dashed rounded-lg border-muted-foreground/20">
                Drop tasks here
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  )
}
