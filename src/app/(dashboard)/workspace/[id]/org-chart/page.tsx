import { AppShell } from "@/components/app-shell"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { OrgTreeView } from "@/components/org-chart/tree-view"

export default async function OrgChartPage({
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
      <div className="p-6 max-w-3xl mx-auto">
        <OrgTreeView workspaceId={id} />
      </div>
    </AppShell>
  )
}
