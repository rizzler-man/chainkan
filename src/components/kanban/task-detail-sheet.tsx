"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { deleteTaskAction, updateTaskAction } from "@/actions/task"
import { toast } from "sonner"
import { Trash2, Calendar, User } from "lucide-react"
import type { TaskData } from "./types"

interface TaskDetailSheetProps {
  task: TaskData | null
  open: boolean
  onOpenChange: (open: boolean) => void
  workspaceId: string
}

const priorityColors: Record<string, string> = {
  low: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  urgent: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
}

const statusLabels: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
}

export function TaskDetailSheet({
  task,
  open,
  onOpenChange,
  workspaceId,
}: TaskDetailSheetProps) {
  const router = useRouter()
  const [title, setTitle] = useState(task?.title ?? "")
  const [description, setDescription] = useState(task?.description ?? "")
  const [priority, setPriority] = useState(task?.priority ?? "medium")
  const [status, setStatus] = useState(task?.status ?? "todo")
  const [saving, setSaving] = useState(false)

  if (!task) return null
  const taskId = task.id

  async function handleSave() {
    setSaving(true)
    const formData = new FormData()
    formData.set("title", title)
    formData.set("description", description)
    formData.set("priority", priority)
    formData.set("status", status)

    const result = await updateTaskAction(workspaceId, taskId, formData)
    setSaving(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Task updated")
      router.refresh()
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this task?")) return
    const result = await deleteTaskAction(workspaceId, taskId)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Task deleted")
      onOpenChange(false)
      router.refresh()
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-normal">
              {statusLabels[status] || status}
            </Badge>
            <Badge className={`${priorityColors[priority]} text-xs`}>
              {priority}
            </Badge>
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="detail-title">Title</Label>
            <Input
              id="detail-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="detail-desc">Description</Label>
            <Textarea
              id="detail-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v ?? "todo")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v ?? "medium")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4" />
              <span>
                Assignee:{" "}
                <span className="font-medium text-foreground">
                  {task.assignee?.user.name || task.assignee?.user.email || "Unassigned"}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4" />
              <span>
                Reporter:{" "}
                <span className="font-medium text-foreground">
                  {task.reporter?.user.name || task.reporter?.user.email || "Unknown"}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                Created:{" "}
                <span className="font-medium text-foreground">
                  {new Date(task.createdAt).toLocaleDateString()}
                </span>
              </span>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} disabled={saving} className="flex-1">
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            <Button variant="destructive" size="icon" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
