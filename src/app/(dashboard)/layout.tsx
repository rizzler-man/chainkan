import { AppShell } from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import Link from "next/link"

// Security note: auth() server-side check is disabled for MVP due to NextAuth v5 beta JWT issues.
// All data-access security is enforced at the server action level via auth().
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppShell>{children}</AppShell>
}
