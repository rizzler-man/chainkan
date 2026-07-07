export interface TaskData {
  id: string
  title: string
  description?: string | null
  status: string
  priority: string
  position: number
  assignee?: {
    user: { name?: string | null; email: string }
  } | null
  reporter?: {
    user: { name?: string | null; email: string }
  } | null
  createdAt: string
}
