"use client"

import { useEffect, useState } from "react"
import { getOrgTreeAction } from "@/actions/member"
import { Loader2, Users, ChevronDown, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface TreeNode {
  id: string
  name: string
  email: string
  role: string
  children: TreeNode[]
}

interface OrgTreeViewProps {
  workspaceId: string
}

const roleColors: Record<string, string> = {
  owner: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900 dark:text-amber-200",
  admin: "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900 dark:text-purple-200",
  member: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900 dark:text-blue-200",
}

function TreeNode({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 2)
  const hasChildren = node.children?.length > 0

  return (
    <div className="select-none">
      <div
        className={cn(
          "flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer",
          depth > 0 && "ml-6"
        )}
        onClick={() => hasChildren && setExpanded(!expanded)}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          )
        ) : (
          <div className="w-4 flex-shrink-0" />
        )}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Users className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{node.name}</p>
            <p className="text-xs text-muted-foreground truncate">{node.email}</p>
          </div>
        </div>
        <Badge className={cn("text-xs font-normal", roleColors[node.role])}>
          {node.role}
        </Badge>
      </div>
      {hasChildren && expanded && (
        <div className="border-l-2 border-muted ml-6 pl-2">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

export function OrgTreeView({ workspaceId }: OrgTreeViewProps) {
  const [tree, setTree] = useState<TreeNode[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getOrgTreeAction(workspaceId).then((t) => {
      setTree(t as unknown as TreeNode[])
      setLoading(false)
    })
  }, [workspaceId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (tree.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
        <Users className="h-12 w-12 mb-2 opacity-30" />
        <p className="text-sm">No org structure yet. Invite members first.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Organization Chart</h2>
      <div className="border rounded-lg p-4 bg-card">
        {tree.map((root) => (
          <TreeNode key={root.id} node={root} />
        ))}
      </div>
    </div>
  )
}
