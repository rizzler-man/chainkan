"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { inviteMemberAction, removeMemberAction, getMembersAction, getOrgTreeAction } from "@/actions/member"
import { toast } from "sonner"
import { Plus, Trash2, Loader2, User, Shield, Crown, UserCog } from "lucide-react"
import { cn } from "@/lib/utils"

interface Member {
  id: string
  userId: string
  name: string
  email: string
  role: string
}

interface MemberListProps {
  workspaceId: string
}

const roleIcons: Record<string, React.ReactNode> = {
  owner: <Crown className="h-4 w-4" />,
  admin: <Shield className="h-4 w-4" />,
  member: <User className="h-4 w-4" />,
}

const roleColors: Record<string, string> = {
  owner: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  admin: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  member: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
}

export function MemberList({ workspaceId }: MemberListProps) {
  const router = useRouter()
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [role, setRole] = useState("member")
  const [parentId, setParentId] = useState("")
  const [inviting, setInviting] = useState(false)
  const [roots, setRoots] = useState<any[]>([])

  async function load() {
    setLoading(true)
    const [m, tree] = await Promise.all([
      getMembersAction(workspaceId),
      getOrgTreeAction(workspaceId),
    ])
    setMembers(m as unknown as Member[])
    setRoots(tree as any[])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [workspaceId])

  // Flatten tree for parent selection
  function flattenTree(nodes: any[], depth = 0): { id: string; name: string; depth: number }[] {
    const result: { id: string; name: string; depth: number }[] = []
    for (const node of nodes) {
      result.push({ id: node.id, name: node.name, depth })
      if (node.children?.length) {
        result.push(...flattenTree(node.children, depth + 1))
      }
    }
    return result
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setInviting(true)

    const formData = new FormData()
    formData.set("email", email)
    formData.set("role", role)
    formData.set("parentMemberId", parentId)

    const result = await inviteMemberAction(workspaceId, formData)
    setInviting(false)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Member invited!")
      setInviteOpen(false)
      setEmail("")
      setRole("member")
      setParentId("")
      load()
    }
  }

  async function handleRemove(memberId: string, name: string) {
    if (!confirm(`Remove ${name} from the workspace?`)) return
    const result = await removeMemberAction(workspaceId, memberId)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Member removed")
      load()
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const flatMembers = flattenTree(roots)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Members ({members.length})</h2>
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogTrigger>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Invite Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite Member</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleInvite} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invite-email">Email address</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="colleague@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-role">Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v ?? "member")}>
                  <SelectTrigger id="invite-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="member">Member</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Reports to (optional)</Label>
                <Select value={parentId} onValueChange={(v) => setParentId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Top level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Top level</SelectItem>
                    {flatMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {"\u00A0".repeat(m.depth * 2)}
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={inviting}>
                {inviting ? "Inviting..." : "Invite Member"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between px-6 py-4"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback>
                      {member.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={cn("text-xs font-normal gap-1", roleColors[member.role])}>
                    {roleIcons[member.role]}
                    {member.role}
                  </Badge>
                  {member.role !== "owner" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleRemove(member.id, member.name)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
