import RequestDashboard from "@/pages/request-dashboard"
/*
import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { ModeToggle } from "@/components/mode-toggle"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Circle,
  Clock3,
  GripVertical,
  LayoutDashboard,
  ListFilter,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react"

type Status = "backlog" | "todo" | "progress" | "review" | "done"
type Priority = "low" | "medium" | "high"

type Task = {
  id: string
  title: string
  description: string
  status: Status
  priority: Priority
  dueDate: string
  assignee: string
  tags: string[]
}

const columns: { id: Status; title: string; tint: string }[] = [
  { id: "backlog", title: "Backlog", tint: "bg-slate-400" },
  { id: "todo", title: "To do", tint: "bg-blue-500" },
  { id: "progress", title: "In progress", tint: "bg-amber-500" },
  { id: "review", title: "Review", tint: "bg-violet-500" },
  { id: "done", title: "Done", tint: "bg-emerald-500" },
]

const seedTasks: Task[] = [
  {
    id: "task-1",
    title: "Define Q3 product goals",
    description: "Align the team on measurable outcomes and success criteria.",
    status: "backlog",
    priority: "medium",
    dueDate: "2026-07-02",
    assignee: "AM",
    tags: ["Planning"],
  },
  {
    id: "task-2",
    title: "Research customer onboarding",
    description: "Review support themes and map the first-run experience.",
    status: "backlog",
    priority: "low",
    dueDate: "2026-07-08",
    assignee: "RK",
    tags: ["Research"],
  },
  {
    id: "task-3",
    title: "Design dashboard wireframes",
    description: "Create responsive layouts for the new analytics dashboard.",
    status: "todo",
    priority: "high",
    dueDate: "2026-06-27",
    assignee: "JL",
    tags: ["Design", "Dashboard"],
  },
  {
    id: "task-4",
    title: "Prepare stakeholder update",
    description: "Summarize delivery status, risks, and decisions needed.",
    status: "todo",
    priority: "medium",
    dueDate: "2026-06-30",
    assignee: "AM",
    tags: ["Comms"],
  },
  {
    id: "task-5",
    title: "Build task detail panel",
    description: "Implement editing, validation, and responsive interactions.",
    status: "progress",
    priority: "high",
    dueDate: "2026-06-26",
    assignee: "RK",
    tags: ["Frontend"],
  },
  {
    id: "task-6",
    title: "Connect activity timeline",
    description: "Display a useful audit trail for task changes.",
    status: "progress",
    priority: "medium",
    dueDate: "2026-07-01",
    assignee: "MS",
    tags: ["Data"],
  },
  {
    id: "task-7",
    title: "Accessibility review",
    description: "Test keyboard navigation, contrast, and screen-reader labels.",
    status: "review",
    priority: "high",
    dueDate: "2026-06-25",
    assignee: "JL",
    tags: ["Quality"],
  },
  {
    id: "task-8",
    title: "Approve project brief",
    description: "Final project scope approved by the core working group.",
    status: "done",
    priority: "low",
    dueDate: "2026-06-20",
    assignee: "AM",
    tags: ["Planning"],
  },
]

const STORAGE_KEY = "flowboard.tasks.v1"
const emptyDraft: Omit<Task, "id"> = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  assignee: "",
  tags: [],
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? (JSON.parse(saved) as Task[]) : seedTasks
  } catch {
    return seedTasks
  }
}

function formatDueDate(value: string) {
  if (!value) return "No due date"
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T12:00:00`))
}

function priorityStyles(priority: Priority) {
  if (priority === "high") return "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
  if (priority === "medium") return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
  return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
}

export default function HomePage() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks)
  const [query, setQuery] = useState("")
  const [priority, setPriority] = useState<Priority | "all">("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState(emptyDraft)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return tasks.filter((task) => {
      const matchesSearch =
        !normalized ||
        `${task.title} ${task.description} ${task.tags.join(" ")} ${task.assignee}`
          .toLowerCase()
          .includes(normalized)
      return matchesSearch && (priority === "all" || task.priority === priority)
    })
  }, [priority, query, tasks])

  const progress = tasks.length
    ? Math.round((tasks.filter((task) => task.status === "done").length / tasks.length) * 100)
    : 0

  function openNewTask(status: Status = "todo") {
    setEditingId(null)
    setDraft({ ...emptyDraft, status })
    setDialogOpen(true)
  }

  function openEditTask(task: Task) {
    setEditingId(task.id)
    setDraft({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      assignee: task.assignee,
      tags: task.tags,
    })
    setDialogOpen(true)
  }

  function saveTask() {
    if (!draft.title.trim()) {
      toast.error("Give this task a title first.")
      return
    }

    if (editingId) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingId ? { ...task, ...draft, title: draft.title.trim() } : task,
        ),
      )
      toast.success("Task updated")
    } else {
      setTasks((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          ...draft,
          title: draft.title.trim(),
        },
      ])
      toast.success("Task added")
    }
    setDialogOpen(false)
  }

  function deleteTask() {
    if (!editingId) return
    setTasks((current) => current.filter((task) => task.id !== editingId))
    setDialogOpen(false)
    toast.success("Task deleted")
  }

  function moveTask(id: string, status: Status) {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, status } : task)))
  }

  function nudgeTask(task: Task, direction: -1 | 1) {
    const currentIndex = columns.findIndex((column) => column.id === task.status)
    const target = columns[currentIndex + direction]
    if (target) moveTask(task.id, target.id)
  }

  return (
    <div className="min-h-dvh bg-[#f6f7fb] text-slate-950 dark:bg-slate-950 dark:text-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
        <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
          <button
            type="button"
            className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20"
            onClick={() => setNavOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            <LayoutDashboard className="size-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold tracking-tight">Flowboard</h1>
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                Code App
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">Product delivery workspace</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center -space-x-2 sm:flex" aria-label="Project members">
              {["AM", "RK", "JL"].map((initials, index) => (
                <span
                  key={initials}
                  className="grid size-8 place-items-center rounded-full border-2 border-white bg-slate-900 text-[10px] font-semibold text-white dark:border-slate-950"
                  style={{ translate: `${index * -1}px` }}
                >
                  {initials}
                </span>
              ))}
            </div>
            <ModeToggle />
            <Button onClick={() => openNewTask()} className="rounded-xl bg-violet-600 hover:bg-violet-700">
              <Plus />
              <span className="hidden sm:inline">New task</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside
          className={`${navOpen ? "flex" : "hidden"} fixed inset-y-16 left-0 z-30 w-64 flex-col border-r border-slate-200 bg-white p-4 shadow-xl md:sticky md:flex md:h-[calc(100dvh-4rem)] md:shadow-none dark:border-slate-800 dark:bg-slate-950`}
        >
          <nav className="space-y-1" aria-label="Main navigation">
            <button className="flex w-full items-center gap-3 rounded-xl bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <LayoutDashboard className="size-4" /> Board
            </button>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900">
              <Clock3 className="size-4" /> Activity
            </button>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900">
              <Users className="size-4" /> Team
            </button>
          </nav>
          <div className="mt-auto rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-4 dark:border-violet-900 dark:from-violet-950/60 dark:to-indigo-950/60">
            <div className="mb-3 grid size-9 place-items-center rounded-xl bg-white text-violet-600 shadow-sm dark:bg-slate-900">
              <Sparkles className="size-4" />
            </div>
            <p className="text-sm font-semibold">Sprint progress</p>
            <p className="mt-1 text-xs text-slate-500">{progress}% of tasks completed</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white dark:bg-slate-800">
              <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <section className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">Project board</p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Website redesign</h2>
              <p className="mt-1 text-sm text-slate-500">Keep the team aligned and work moving forward.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative min-w-0 sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tasks..."
                  className="h-10 rounded-xl bg-white pl-9 dark:bg-slate-900"
                />
                <span className="sr-only">Search tasks</span>
              </label>
              <label className="relative">
                <ListFilter className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as Priority | "all")}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none focus:ring-2 focus:ring-violet-500 sm:w-40 dark:border-slate-800 dark:bg-slate-900"
                  aria-label="Filter by priority"
                >
                  <option value="all">All priorities</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              </label>
            </div>
          </section>

          <section className="kanban-grid" aria-label="Kanban board">
            {columns.map((column) => {
              const columnTasks = filteredTasks.filter((task) => task.status === column.id)
              return (
                <div
                  key={column.id}
                  className="kanban-column"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (draggedId) moveTask(draggedId, column.id)
                    setDraggedId(null)
                  }}
                >
                  <div className="mb-3 flex items-center gap-2 px-1">
                    <span className={`size-2 rounded-full ${column.tint}`} />
                    <h3 className="text-sm font-semibold">{column.title}</h3>
                    <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800">
                      {columnTasks.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => openNewTask(column.id)}
                      className="ml-auto grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-violet-600 dark:hover:bg-slate-900"
                      aria-label={`Add task to ${column.title}`}
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {columnTasks.map((task) => (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggedId(task.id)}
                        onDragEnd={() => setDraggedId(null)}
                        className={`group cursor-grab rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.04)] transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-slate-200/50 active:cursor-grabbing dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-800 dark:hover:shadow-none ${
                          draggedId === task.id ? "opacity-40" : ""
                        }`}
                        onDoubleClick={() => openEditTask(task)}
                      >
                        <div className="flex items-start gap-2">
                          <GripVertical className="mt-0.5 size-4 shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-2">
                              <h4 className="flex-1 text-sm font-semibold leading-5">{task.title}</h4>
                              <button
                                type="button"
                                onClick={() => openEditTask(task)}
                                className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                aria-label={`Edit ${task.title}`}
                              >
                                <MoreHorizontal className="size-4" />
                              </button>
                            </div>
                            <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">{task.description}</p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          <span className={`rounded-md px-2 py-1 text-[10px] font-bold capitalize ${priorityStyles(task.priority)}`}>
                            {task.priority}
                          </span>
                          {task.tags.map((tag) => (
                            <span key={tag} className="rounded-md bg-violet-50 px-2 py-1 text-[10px] font-medium text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="mt-4 flex items-center border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800">
                          <span className="grid size-7 place-items-center rounded-full bg-slate-900 text-[9px] font-bold text-white">
                            {task.assignee || "—"}
                          </span>
                          <span className="ml-2 flex items-center gap-1">
                            <CalendarDays className="size-3.5" />
                            {formatDueDate(task.dueDate)}
                          </span>
                          <div className="ml-auto flex gap-1 opacity-60 transition group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => nudgeTask(task, -1)}
                              disabled={task.status === "backlog"}
                              className="grid size-6 place-items-center rounded-md hover:bg-slate-100 disabled:opacity-20 dark:hover:bg-slate-800"
                              aria-label="Move task left"
                            >
                              <ArrowLeft className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => nudgeTask(task, 1)}
                              disabled={task.status === "done"}
                              className="grid size-6 place-items-center rounded-md hover:bg-slate-100 disabled:opacity-20 dark:hover:bg-slate-800"
                              aria-label="Move task right"
                            >
                              {task.status === "review" ? <Check className="size-3.5" /> : <ArrowRight className="size-3.5" />}
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}

                    {columnTasks.length === 0 && (
                      <button
                        type="button"
                        onClick={() => openNewTask(column.id)}
                        className="flex min-h-28 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 text-xs text-slate-400 transition hover:border-violet-300 hover:bg-violet-50/50 hover:text-violet-600 dark:border-slate-800 dark:hover:bg-violet-950/20"
                      >
                        <Circle className="mb-2 size-4" />
                        Drop a task here
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </section>

          {filteredTasks.length === 0 && (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-800">
              <p className="font-semibold">No matching tasks</p>
              <p className="mt-1 text-sm text-slate-500">Try another search or clear the priority filter.</p>
              <Button
                variant="outline"
                className="mt-4 rounded-xl"
                onClick={() => {
                  setQuery("")
                  setPriority("all")
                }}
              >
                <X /> Clear filters
              </Button>
            </div>
          )}
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit task" : "Create a task"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Update the details and keep the board current." : "Add a clear, actionable item to the board."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                autoFocus
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                placeholder="What needs to happen?"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="task-description">Description</Label>
              <Textarea
                id="task-description"
                value={draft.description}
                onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                placeholder="Add context, outcomes, or useful notes."
                className="min-h-24"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="task-status">Status</Label>
                <select
                  id="task-status"
                  value={draft.status}
                  onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as Status }))}
                  className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {columns.map((column) => <option key={column.id} value={column.id}>{column.title}</option>)}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="task-priority">Priority</Label>
                <select
                  id="task-priority"
                  value={draft.priority}
                  onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.value as Priority }))}
                  className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="task-date">Due date</Label>
                <Input
                  id="task-date"
                  type="date"
                  value={draft.dueDate}
                  onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="task-assignee">Assignee initials</Label>
                <Input
                  id="task-assignee"
                  maxLength={3}
                  value={draft.assignee}
                  onChange={(event) => setDraft((current) => ({ ...current, assignee: event.target.value.toUpperCase() }))}
                  placeholder="AM"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="task-tags">Tags</Label>
              <Input
                id="task-tags"
                value={draft.tags.join(", ")}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 3),
                  }))
                }
                placeholder="Design, Research"
              />
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            {editingId ? (
              <Button variant="ghost" className="text-rose-600 hover:text-rose-700" onClick={deleteTask}>
                <Trash2 /> Delete
              </Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={saveTask} className="bg-violet-600 hover:bg-violet-700">
                {editingId ? "Save changes" : "Create task"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
*/

export default RequestDashboard
