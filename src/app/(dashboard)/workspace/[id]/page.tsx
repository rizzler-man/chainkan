import { AppShell } from "@/components/app-shell"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { KanbanBoard } from "@/components/kanban/board"

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user) {
    redirect("/signin")
  }

  const { id } = await params

  return (
    <AppShell workspaceId={id}>
      <div className="p-6">
        <KanbanBoard workspaceId={id} />
      </div>
    </AppShell>
  )
}
