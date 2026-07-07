"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getWorkspacesAction } from "@/actions/workspace"
import { Loader2 } from "lucide-react"

interface Workspace {
  id: string
  name: string
  slug: string
}

interface WorkspaceSwitcherProps {
  currentWorkspaceId?: string
  onSwitch?: () => void
}

export function WorkspaceSwitcher({
  currentWorkspaceId,
  onSwitch,
}: WorkspaceSwitcherProps) {
  const router = useRouter()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getWorkspacesAction().then((ws) => {
      setWorkspaces(ws as unknown as Workspace[])
      setLoading(false)
    })
  }, [])

  function handleChange(workspaceId: string) {
    router.push(`/workspace/${workspaceId}`)
    onSwitch?.()
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" />
        Loading...
      </div>
    )
  }

  return (
    <Select value={currentWorkspaceId} onValueChange={(v) => v && handleChange(v)}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select workspace" />
      </SelectTrigger>
      <SelectContent>
        {workspaces.map((ws) => (
          <SelectItem key={ws.id} value={ws.id}>
            {ws.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
