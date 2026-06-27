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
import { AgentChat } from "@/features/agent/agent-chat"
import { toast } from "sonner"
import {
  Bot,
  Check,
  ChevronDown,
  Circle,
  ClipboardList,
  DatabaseZap,
  LayoutDashboard,
  ListFilter,
  Loader2,
  MapPin,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react"
import {
  Ppa_requestsService,
  RESTCitiesService,
  SystemusersService,
  type Ppa_requestsModel,
  type SystemusersModel,
} from "@/generated"
import {
  Ppa_requestsppa_priority,
  Ppa_requestsppa_requeststatus,
} from "@/generated/models/Ppa_requestsModel"

type RequestRecord = Ppa_requestsModel.Ppa_requests
type UserRecord = SystemusersModel.Systemusers
type Priority = Ppa_requestsModel.Ppa_requestsppa_priority
type RequestStatus = Ppa_requestsModel.Ppa_requestsppa_requeststatus

type RequestDraft = {
  ppa_name: string
  ppa_requeststatus: RequestStatus
  ppa_requestdetails: string
  assignedToId: string
  ppa_priority: Priority
  ppa_location: string
  ppa_tags: string
}

type SeedRequest = {
  name: string
  status: RequestStatus
  details: string
  priority: Priority
  location: string
  tags: string
}

type CountrySuggestion = {
  label: string
  value: string
}

type RestCountriesObject = {
  "names.common"?: string
  "codes.alpha_2"?: string
  "flag.emoji"?: string
  capitals?: string[]
  region?: string
  subregion?: string
}

type RestCountriesResponse = {
  objects?: RestCountriesObject[]
  data?: {
    objects?: RestCountriesObject[]
  }
}

type OpenMeteoLocation = {
  id: number
  name: string
  admin1?: string
  country?: string
  country_code?: string
  latitude?: number
  longitude?: number
}

type OpenMeteoResponse = {
  results?: OpenMeteoLocation[]
}

const REQUEST_SELECT = [
  "ppa_requestid",
  "ppa_name",
  "ppa_requeststatus",
  "ppa_requestdetails",
  "_ppa_assignedto_value",
  "ppa_priority",
  "ppa_location",
  "ppa_tags",
  "createdon",
  "modifiedon",
]

const USER_SELECT = ["systemuserid", "fullname", "internalemailaddress", "isdisabled"]
const COUNTRY_RESPONSE_FIELDS = "names.common,codes.alpha_2,flag.emoji,capitals,region,subregion"
const fallbackLocations: CountrySuggestion[] = [
  { label: "New York - New York, United States", value: "New York, New York, United States" },
  { label: "New York City - New York, United States", value: "New York City, New York, United States" },
  { label: "Los Angeles - California, United States", value: "Los Angeles, California, United States" },
  { label: "San Francisco - California, United States", value: "San Francisco, California, United States" },
  { label: "Chicago - Illinois, United States", value: "Chicago, Illinois, United States" },
  { label: "Seattle - Washington, United States", value: "Seattle, Washington, United States" },
  { label: "Dallas - Texas, United States", value: "Dallas, Texas, United States" },
  { label: "Phoenix - Arizona, United States", value: "Phoenix, Arizona, United States" },
  { label: "Toronto - Ontario, Canada", value: "Toronto, Ontario, Canada" },
  { label: "Vancouver - British Columbia, Canada", value: "Vancouver, British Columbia, Canada" },
  { label: "Ottawa - Ontario, Canada", value: "Ottawa, Ontario, Canada" },
  { label: "Canada - Capital: Ottawa - Americas", value: "Ottawa, Canada" },
  { label: "India - Capital: New Delhi - Asia", value: "New Delhi, India" },
  { label: "United States - Capital: Washington, D.C. - Americas", value: "Washington, D.C., United States" },
]

const statusTints: Record<RequestStatus, string> = {
  1: "bg-slate-400",
  2: "bg-sky-500",
  3: "bg-amber-500",
  4: "bg-rose-500",
  5: "bg-orange-500",
  6: "bg-cyan-500",
  7: "bg-emerald-500",
}

const emptyDraft: RequestDraft = {
  ppa_name: "",
  ppa_requeststatus: 1,
  ppa_requestdetails: "",
  assignedToId: "",
  ppa_priority: 2,
  ppa_location: "",
  ppa_tags: "",
}

const seedRequests: SeedRequest[] = [
  {
    name: "New laptop for finance analyst",
    status: 1,
    details: "Finance needs a replacement laptop with Power BI Desktop and Excel add-ins for month-end reporting.",
    priority: 1,
    location: "Los Angeles",
    tags: "Hardware, Finance",
  },
  {
    name: "Shared mailbox access for AP team",
    status: 2,
    details: "Accounts payable team needs access to the vendor invoices shared mailbox before the next payment run.",
    priority: 2,
    location: "Seattle",
    tags: "Access, Email",
  },
  {
    name: "Budget review for field tablets",
    status: 3,
    details: "Operations requested twelve rugged tablets. Finance is reviewing available budget and procurement timing.",
    priority: 2,
    location: "Phoenix",
    tags: "Procurement, Finance Review",
  },
  {
    name: "Conference room display replacement",
    status: 6,
    details: "Main boardroom display has intermittent HDMI failures. Pre-approved for replacement under facilities budget.",
    priority: 3,
    location: "Chicago",
    tags: "Facilities, AV",
  },
  {
    name: "Urgent VPN access for contractor",
    status: 5,
    details: "Contractor request returned for manager confirmation and end date before access can be granted.",
    priority: 1,
    location: "Remote",
    tags: "Security, Access",
  },
  {
    name: "Mobile hotspot for sales travel",
    status: 7,
    details: "Approved hotspot request for sales roadshow coverage in areas with unreliable venue Wi-Fi.",
    priority: 3,
    location: "Dallas",
    tags: "Network, Sales",
  },
  {
    name: "Office move equipment checklist",
    status: 4,
    details: "Rejected because the move date and department cost center were missing from the original request.",
    priority: 2,
    location: "New York",
    tags: "Facilities, Move",
  },
]

function choiceEntries<T extends Record<number, string>>(choices: T) {
  return Object.entries(choices).map(([value, label]) => ({
    value: Number(value) as keyof T,
    label: label.replace(/_/g, " "),
  }))
}

const statusChoices = choiceEntries(Ppa_requestsppa_requeststatus) as {
  value: RequestStatus
  label: string
}[]

const priorityChoices = choiceEntries(Ppa_requestsppa_priority) as {
  value: Priority
  label: string
}[]

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  if (error && typeof error === "object") {
    const detail = error as Record<string, unknown>
    return String(detail.message ?? detail.errorMessage ?? detail.statusText ?? JSON.stringify(detail))
  }

  return "Power Apps data operation failed."
}

function unwrap<T>(result: { success: boolean; data: T; error?: unknown }) {
  if (!result.success) {
    throw new Error(errorMessage(result.error))
  }

  return result.data
}

function getPriorityLabel(request: RequestRecord) {
  return Ppa_requestsppa_priority[request.ppa_priority ?? 2]
}

function getStatusLabel(request: RequestRecord) {
  return Ppa_requestsppa_requeststatus[request.ppa_requeststatus ?? 1]
}

function priorityStyles(priority?: Priority) {
  if (priority === 1) return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-300"
  if (priority === 2) return "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-300"
  return "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
}

function formatDate(value?: string) {
  if (!value) return "Not modified yet"

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value))
}

function userLabel(user: UserRecord) {
  return user.fullname || user.internalemailaddress || user.systemuserid
}

function splitTags(value?: string) {
  return (value ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
}

function normalizeTags(tags: string[]) {
  return Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean))).join(", ")
}

function assignedToLabel(request: RequestRecord, users: UserRecord[]) {
  const user = users.find((item) => item.systemuserid === request._ppa_assignedto_value)
  return user ? userLabel(user) : "Unassigned"
}

function countrySuggestionsFromResponse(response: unknown): CountrySuggestion[] {
  const payload = response as RestCountriesResponse | RestCountriesObject[] | undefined
  const countries = Array.isArray(payload)
    ? payload
    : payload?.data?.objects ?? payload?.objects ?? []

  return countries
    .map((country) => {
      const name = country["names.common"]
      if (!name) return undefined

      const capital = country.capitals?.[0]
      const parts = [
        country["flag.emoji"],
        name,
        capital ? `Capital: ${capital}` : undefined,
        country.region,
      ].filter(Boolean)

      return {
        label: parts.join(" - "),
        value: capital ? `${capital}, ${name}` : name,
      }
    })
    .filter((country): country is CountrySuggestion => Boolean(country))
}

function localLocationSuggestions(searchText: string) {
  const normalized = normalizeLocationSearch(searchText).toLowerCase()
  const original = searchText.trim().toLowerCase()

  return fallbackLocations.filter((location) => {
    const haystack = `${location.label} ${location.value}`.toLowerCase()
    return haystack.includes(normalized) || haystack.includes(original)
  })
}

function normalizeLocationSearch(value: string) {
  const normalized = value.trim().toLowerCase()
  if (normalized === "nyc") return "New York"
  if (normalized === "la") return "Los Angeles"
  if (normalized === "sf") return "San Francisco"
  return value.trim()
}

function citySuggestionsFromResponse(response: OpenMeteoResponse): CountrySuggestion[] {
  return (response.results ?? []).map((location) => {
    const details = [location.admin1, location.country].filter(Boolean).join(", ")
    const label = details ? `${location.name} - ${details}` : location.name
    const value = [location.name, location.admin1, location.country].filter(Boolean).join(", ")

    return {
      label,
      value,
    }
  })
}

async function searchCities(searchText: string) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search")
  url.searchParams.set("name", normalizeLocationSearch(searchText))
  url.searchParams.set("count", "8")
  url.searchParams.set("language", "en")
  url.searchParams.set("format", "json")

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`City lookup returned ${response.status}`)
  }

  return citySuggestionsFromResponse(await response.json() as OpenMeteoResponse)
}

function draftFromRequest(request: RequestRecord): RequestDraft {
  return {
    ppa_name: request.ppa_name ?? "",
    ppa_requeststatus: request.ppa_requeststatus ?? 1,
    ppa_requestdetails: request.ppa_requestdetails ?? "",
    assignedToId: request._ppa_assignedto_value ?? "",
    ppa_priority: request.ppa_priority ?? 2,
    ppa_location: request.ppa_location ?? "",
    ppa_tags: request.ppa_tags ?? "",
  }
}

function buildPayload(draft: RequestDraft) {
  const payload: Partial<Ppa_requestsModel.Ppa_requestsBase> = {
    ppa_name: draft.ppa_name.trim(),
    ppa_requeststatus: draft.ppa_requeststatus,
    ppa_requestdetails: draft.ppa_requestdetails.trim() || undefined,
    ppa_priority: draft.ppa_priority,
    ppa_location: draft.ppa_location.trim() || undefined,
    ppa_tags: draft.ppa_tags.trim() || undefined,
  }

  if (draft.assignedToId) {
    payload["ppa_Assignedto@odata.bind"] = `/systemusers(${draft.assignedToId})`
  }

  return payload
}

export default function RequestDashboard() {
  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [query, setQuery] = useState("")
  const [priority, setPriority] = useState<Priority | "all">("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<RequestDraft>(emptyDraft)
  const [assignedSearch, setAssignedSearch] = useState("")
  const [assignedDropdownOpen, setAssignedDropdownOpen] = useState(false)
  const [tagInput, setTagInput] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isSeeding, setIsSeeding] = useState(false)
  const [isSearchingCountries, setIsSearchingCountries] = useState(false)
  const [countrySuggestions, setCountrySuggestions] = useState<CountrySuggestion[]>([])
  const [agentOpen, setAgentOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)

  async function loadData() {
    setIsLoading(true)
    try {
      const requestResult = await Ppa_requestsService.getAll({
        select: REQUEST_SELECT,
        orderBy: ["modifiedon desc"],
        top: 100,
      })
      setRequests(unwrap(requestResult))
    } catch (error) {
      toast.error(`Could not load requests: ${errorMessage(error)}`)
    }

    try {
      const userResult = await SystemusersService.getAll({
        select: USER_SELECT,
        filter: "isdisabled eq false",
        orderBy: ["fullname asc"],
        top: 50,
      })
      setUsers(unwrap(userResult))
    } catch (error) {
      setUsers([])
      toast.warning(`Assigned to choices unavailable: ${errorMessage(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  useEffect(() => {
    if (!dialogOpen) {
      setCountrySuggestions([])
      return
    }

    const searchText = draft.ppa_location.trim()
    if (searchText.length < 2) {
      setCountrySuggestions([])
      return
    }

    setCountrySuggestions(localLocationSuggestions(searchText))

    const timeoutId = window.setTimeout(async () => {
      setIsSearchingCountries(true)
      try {
        const [cityResult, countryResult] = await Promise.allSettled([
          searchCities(searchText),
          RESTCitiesService.SearchCountries(searchText, 8, COUNTRY_RESPONSE_FIELDS),
        ])

        const citySuggestions = cityResult.status === "fulfilled" ? cityResult.value : []
        const countrySuggestions =
          countryResult.status === "fulfilled"
            ? countrySuggestionsFromResponse(
                unwrap(countryResult.value as unknown as { success: boolean; data: unknown; error?: unknown }),
              )
            : []

        const seen = new Set<string>()
        const suggestions = [
          ...localLocationSuggestions(searchText),
          ...citySuggestions,
          ...countrySuggestions,
        ].filter((suggestion) => {
          const key = suggestion.value.toLowerCase()
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })

        setCountrySuggestions(suggestions)
      } catch (error) {
        setCountrySuggestions([])
        console.warn(`Country lookup failed: ${errorMessage(error)}`)
      } finally {
        setIsSearchingCountries(false)
      }
    }, 350)

    return () => window.clearTimeout(timeoutId)
  }, [dialogOpen, draft.ppa_location])

  const filteredRequests = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return requests.filter((request) => {
      const matchesSearch =
        !normalized ||
        [
          request.ppa_name,
          request.ppa_requestdetails,
          assignedToLabel(request, users),
          request.ppa_location,
          request.ppa_tags,
          getPriorityLabel(request),
          getStatusLabel(request),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(normalized)

      return matchesSearch && (priority === "all" || request.ppa_priority === priority)
    })
  }, [priority, query, requests, users])

  const filteredUsers = useMemo(() => {
    const normalized = assignedSearch.trim().toLowerCase()
    if (!normalized) return []

    return users
      .filter((user) => (user.fullname ?? "").toLowerCase().includes(normalized))
      .slice(0, 8)
  }, [assignedSearch, users])

  const approvedCount = requests.filter((request) => request.ppa_requeststatus === 7).length
  const submittedCount = requests.filter((request) => request.ppa_requeststatus === 2).length
  const highPriorityCount = requests.filter((request) => request.ppa_priority === 1).length

  function openNewRequest(status: RequestStatus = 1) {
    setEditingId(null)
    setDraft({ ...emptyDraft, ppa_requeststatus: status })
    setAssignedSearch("")
    setAssignedDropdownOpen(false)
    setTagInput("")
    setDialogOpen(true)
  }

  function openEditRequest(request: RequestRecord) {
    setEditingId(request.ppa_requestid)
    setDraft(draftFromRequest(request))
    const assignedUser = users.find((user) => user.systemuserid === request._ppa_assignedto_value)
    setAssignedSearch(assignedUser ? userLabel(assignedUser) : "")
    setAssignedDropdownOpen(false)
    setTagInput("")
    setDialogOpen(true)
  }

  async function saveRequest() {
    const draftToSave = {
      ...draft,
      ppa_tags: normalizeTags([...splitTags(draft.ppa_tags), tagInput]),
    }

    if (!draftToSave.ppa_name.trim()) {
      toast.error("Request Name is required.")
      return
    }

    setIsSaving(true)
    try {
      if (editingId) {
        unwrap(await Ppa_requestsService.update(editingId, buildPayload(draftToSave)))
        toast.success("Request updated")
      } else {
        unwrap(
          await Ppa_requestsService.create({
            ...buildPayload(draftToSave),
            statecode: 0,
          } as Omit<Ppa_requestsModel.Ppa_requestsBase, "ppa_requestid">),
        )
        toast.success("Request created")
      }

      setDialogOpen(false)
      setTagInput("")
      await loadData()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save request.")
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteRequest() {
    if (!editingId) return

    setIsSaving(true)
    try {
      await Ppa_requestsService.delete(editingId)
      setRequests((current) => current.filter((request) => request.ppa_requestid !== editingId))
      setDialogOpen(false)
      toast.success("Request deleted")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete request.")
    } finally {
      setIsSaving(false)
    }
  }

  async function updateStatus(request: RequestRecord, status: RequestStatus) {
    try {
      unwrap(await Ppa_requestsService.update(request.ppa_requestid, { ppa_requeststatus: status }))
      toast.success("Status updated")
      await loadData()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update status.")
    }
  }

  async function generateTestData() {
    const existingNames = new Set(requests.map((request) => request.ppa_name.trim().toLowerCase()))
    const recordsToCreate = seedRequests.filter((request) => !existingNames.has(request.name.toLowerCase()))

    if (recordsToCreate.length === 0) {
      toast.info("Test data is already in the table.")
      return
    }

    setIsSeeding(true)
    try {
      await Promise.all(
        recordsToCreate.map((request, index) => {
          const assignedUser = users.length ? users[index % users.length] : undefined
          const assignedUserBinding = assignedUser
            ? { "ppa_Assignedto@odata.bind": `/systemusers(${assignedUser.systemuserid})` }
            : {}

          return Ppa_requestsService.create({
            ppa_name: request.name,
            ppa_requeststatus: request.status,
            ppa_requestdetails: request.details,
            ppa_priority: request.priority,
            ppa_location: request.location,
            ppa_tags: request.tags,
            statecode: 0,
            ...assignedUserBinding,
          } as Omit<Ppa_requestsModel.Ppa_requestsBase, "ppa_requestid">)
        }),
      )

      toast.success(`Created ${recordsToCreate.length} test requests`)
      await loadData()
    } catch (error) {
      toast.error(`Could not generate test data: ${errorMessage(error)}`)
    } finally {
      setIsSeeding(false)
    }
  }

  function addTag(rawTag: string) {
    const nextTag = rawTag.trim()
    if (!nextTag) return

    setDraft((current) => ({
      ...current,
      ppa_tags: normalizeTags([...splitTags(current.ppa_tags), nextTag]),
    }))
    setTagInput("")
  }

  function removeTag(tagToRemove: string) {
    setDraft((current) => ({
      ...current,
      ppa_tags: normalizeTags(splitTags(current.ppa_tags).filter((tag) => tag !== tagToRemove)),
    }))
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-5">
          <button
            type="button"
            className="grid size-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
            onClick={() => setNavOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            <LayoutDashboard className="size-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold">Requests</h1>
            <p className="hidden text-xs text-slate-500 sm:block">ppa_request</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ModeToggle />
            <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={isLoading}>
              {isLoading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => void generateTestData()} disabled={isLoading || isSeeding}>
              {isSeeding ? <Loader2 className="animate-spin" /> : <DatabaseZap />}
              <span className="hidden lg:inline">Seed data</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAgentOpen((open) => !open)}>
              <Bot />
              <span className="hidden lg:inline">Ask agent</span>
            </Button>
            <Button size="sm" onClick={() => openNewRequest()} className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white">
              <Plus />
              <span className="hidden sm:inline">New request</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside
          className={`${navOpen ? "flex" : "hidden"} fixed inset-y-14 left-0 z-30 w-60 flex-col border-r border-slate-200 bg-white p-3 shadow-xl md:sticky md:flex md:h-[calc(100dvh-3.5rem)] md:shadow-none dark:border-slate-800 dark:bg-slate-950`}
        >
          <nav className="space-y-1" aria-label="Main navigation">
            <button className="flex w-full items-center gap-2 rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-900 dark:bg-slate-900 dark:text-slate-100">
              <ClipboardList className="size-4" /> Requests
            </button>
          </nav>
          <div className="mt-5 space-y-1.5">
            <div className="flex items-center justify-between rounded-md px-3 py-2 text-sm">
              <p className="text-slate-500">Total</p>
              <p className="font-semibold">{requests.length}</p>
            </div>
            <div className="flex items-center justify-between rounded-md px-3 py-2 text-sm">
              <p className="text-slate-500">Approved</p>
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">{approvedCount}</p>
            </div>
            <div className="flex items-center justify-between rounded-md px-3 py-2 text-sm">
              <p className="text-slate-500">Submitted</p>
              <p className="font-semibold text-sky-700 dark:text-sky-300">{submittedCount}</p>
            </div>
            <div className="flex items-center justify-between rounded-md px-3 py-2 text-sm">
              <p className="text-slate-500">High priority</p>
              <p className="font-semibold text-rose-700 dark:text-rose-300">{highPriorityCount}</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-5">
          <section className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Request queue</h2>
              <p className="mt-0.5 text-sm text-slate-500">Review, assign, and update request records.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative min-w-0 sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search requests..."
                  className="h-9 bg-white pl-9 text-sm dark:bg-slate-900"
                />
                <span className="sr-only">Search requests</span>
              </label>
              <label className="relative">
                <ListFilter className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value === "all" ? "all" : Number(event.target.value) as Priority)}
                  className="h-9 w-full appearance-none rounded-md border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-950 outline-none focus:ring-2 focus:ring-slate-500 sm:w-44 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-50"
                  aria-label="Filter by priority"
                >
                  <option value="all">All priorities</option>
                  {priorityChoices.map((choice) => (
                    <option key={choice.value} value={choice.value}>{choice.label}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              </label>
            </div>
          </section>

          {isLoading ? (
            <div className="grid min-h-80 place-items-center rounded-md border border-dashed border-slate-300 bg-white dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" />
                Loading requests
              </div>
            </div>
          ) : (
            <section className="kanban-grid" aria-label="Request status board">
              {statusChoices.map((status) => {
                const statusRequests = filteredRequests.filter((request) => request.ppa_requeststatus === status.value)
                return (
                  <div key={status.value} className="kanban-column">
                    <div className="mb-2 flex items-center gap-2 px-0.5">
                      <span className={`size-2 rounded-full ${statusTints[status.value]}`} />
                      <h3 className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">{status.label}</h3>
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {statusRequests.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => openNewRequest(status.value)}
                        className="ml-auto grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-900"
                        aria-label={`Add request to ${status.label}`}
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      {statusRequests.map((request) => (
                        <article
                          key={request.ppa_requestid}
                          className="group rounded-md border border-slate-200 bg-white p-3 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700"
                          onDoubleClick={() => openEditRequest(request)}
                        >
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start gap-2">
                                <h4 className="flex-1 text-sm font-medium leading-5 text-slate-950 dark:text-slate-100">{request.ppa_name}</h4>
                                <button
                                  type="button"
                                  onClick={() => openEditRequest(request)}
                                  className="grid size-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                  aria-label={`Edit ${request.ppa_name}`}
                                >
                                  <MoreHorizontal className="size-4" />
                                </button>
                              </div>
                              <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                                {request.ppa_requestdetails || "No request details"}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${priorityStyles(request.ppa_priority)}`}>
                              {getPriorityLabel(request)}
                            </span>
                            {splitTags(request.ppa_tags).map((tag) => (
                              <span key={tag} className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                                {tag}
                              </span>
                            ))}
                          </div>

                          <div className="mt-3 grid gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <UserRound className="size-3.5" />
                              {assignedToLabel(request, users)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <MapPin className="size-3.5" />
                              {request.ppa_location || "No location"}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Modified {formatDate(request.modifiedon)}
                            </span>
                          </div>

                          <select
                            value={request.ppa_requeststatus ?? 1}
                            onChange={(event) => void updateStatus(request, Number(event.target.value) as RequestStatus)}
                            className="mt-3 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-950 outline-none focus:ring-2 focus:ring-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-50"
                            aria-label={`Change status for ${request.ppa_name}`}
                          >
                            {statusChoices.map((choice) => (
                              <option key={choice.value} value={choice.value}>{choice.label}</option>
                            ))}
                          </select>
                        </article>
                      ))}

                      {statusRequests.length === 0 && (
                        <button
                          type="button"
                          onClick={() => openNewRequest(status.value)}
                          className="flex min-h-24 w-full flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-white/50 text-xs text-slate-400 transition hover:border-slate-400 hover:bg-white dark:border-slate-800 dark:bg-slate-900/30 dark:hover:bg-slate-900"
                        >
                          <Circle className="mb-2 size-4" />
                          Add request
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {!isLoading && filteredRequests.length === 0 && (
            <div className="mt-6 rounded-md border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-950">
              <p className="font-semibold">No matching requests</p>
              <p className="mt-1 text-sm text-slate-500">Try another search or clear the priority filter.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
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

      {agentOpen && (
        <aside className="fixed inset-y-14 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="grid size-8 place-items-center rounded-md border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200">
              <Bot className="size-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">FlowBoard agent</h2>
              <p className="text-xs text-slate-500">Conversational assistant</p>
            </div>
            <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={() => setAgentOpen(false)} aria-label="Close agent">
              <X />
            </Button>
          </div>

          <div className="min-h-0 flex-1">
            <AgentChat />
          </div>
        </aside>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto border-slate-200 bg-white p-0 shadow-xl sm:max-w-2xl dark:border-slate-800 dark:bg-slate-950">
          <DialogHeader className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <DialogTitle>{editingId ? "Edit request" : "Create request"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Update the request record." : "Add a request record."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 px-5 py-4">
            <div className="grid gap-2">
              <Label htmlFor="request-name">Request Name</Label>
              <Input
                id="request-name"
                autoFocus
                value={draft.ppa_name}
                onChange={(event) => setDraft((current) => ({ ...current, ppa_name: event.target.value }))}
                placeholder="Rushi T1"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="request-details">Request Details</Label>
              <Textarea
                id="request-details"
                value={draft.ppa_requestdetails}
                onChange={(event) => setDraft((current) => ({ ...current, ppa_requestdetails: event.target.value }))}
                placeholder="Describe the request."
                className="min-h-24"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="request-status">Request Status</Label>
                <select
                  id="request-status"
                  value={draft.ppa_requeststatus}
                  onChange={(event) => setDraft((current) => ({ ...current, ppa_requeststatus: Number(event.target.value) as RequestStatus }))}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground dark:bg-slate-950 dark:text-slate-50"
                >
                  {statusChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
                </select>
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="request-priority">Priority</Label>
                <select
                  id="request-priority"
                  value={draft.ppa_priority}
                  onChange={(event) => setDraft((current) => ({ ...current, ppa_priority: Number(event.target.value) as Priority }))}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground dark:bg-slate-950 dark:text-slate-50"
                >
                  {priorityChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
                </select>
              </div>
              <div className="grid min-w-0 gap-2 sm:col-span-2">
                <Label htmlFor="request-assigned-to">Assigned to</Label>
                <Input
                  id="request-assigned-to"
                  value={assignedSearch}
                  onChange={(event) => {
                    setAssignedSearch(event.target.value)
                    setAssignedDropdownOpen(event.target.value.trim().length > 0)
                    setDraft((current) => ({ ...current, assignedToId: "" }))
                  }}
                  onFocus={() => setAssignedDropdownOpen(assignedSearch.trim().length > 0)}
                  onBlur={() => window.setTimeout(() => setAssignedDropdownOpen(false), 150)}
                  placeholder="Search users"
                />
                {assignedDropdownOpen && assignedSearch.trim().length > 0 && (
                  <div className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                    <button
                      type="button"
                      className="block w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                      onClick={() => {
                        setDraft((current) => ({ ...current, assignedToId: "" }))
                        setAssignedSearch("")
                        setAssignedDropdownOpen(false)
                      }}
                    >
                      Unassigned
                    </button>
                    {filteredUsers.map((user) => (
                      <button
                        key={user.systemuserid}
                        type="button"
                        className="block w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setDraft((current) => ({ ...current, assignedToId: user.systemuserid }))
                          setAssignedSearch(user.fullname ?? userLabel(user))
                          setAssignedDropdownOpen(false)
                        }}
                      >
                        <span className="block font-medium">{user.fullname ?? userLabel(user)}</span>
                        {user.internalemailaddress ? (
                          <span className="block text-[11px] text-slate-500">{user.internalemailaddress}</span>
                        ) : null}
                      </button>
                    ))}
                    {filteredUsers.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-500">No users found by FullName</div>
                    ) : null}
                  </div>
                )}
              </div>
              <div className="grid min-w-0 gap-2 sm:col-span-2">
                <Label htmlFor="request-location">Location</Label>
                <Input
                  id="request-location"
                  value={draft.ppa_location}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, ppa_location: event.target.value }))
                  }}
                  placeholder="Type a city, country, or capital"
                />
                {draft.ppa_location.trim().length >= 2 && (
                  <div className="max-h-52 overflow-y-auto rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                    {isSearchingCountries && (
                      <div className="flex items-center gap-2 px-3 py-2 text-xs text-slate-500">
                        <Loader2 className="size-3.5 animate-spin" />
                        Searching locations
                      </div>
                    )}
                    {!isSearchingCountries && countrySuggestions.length > 0 ? (
                      countrySuggestions.map((country) => (
                        <button
                          key={country.label}
                          type="button"
                          className="block w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                          onClick={() => {
                            setDraft((current) => ({ ...current, ppa_location: country.value }))
                            setCountrySuggestions([])
                          }}
                        >
                          {country.label}
                        </button>
                      ))
                    ) : null}
                    {!isSearchingCountries && countrySuggestions.length === 0 ? (
                      <button
                        type="button"
                        className="block w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => setCountrySuggestions([])}
                      >
                        Use "{draft.ppa_location.trim()}"
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="request-tags">Tags</Label>
              <div className="flex min-h-9 flex-wrap items-center gap-2 rounded-md border border-input bg-background px-2 py-1 dark:bg-slate-950">
                {splitTags(draft.ppa_tags).map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                    {tag}
                    <button
                      type="button"
                      className="text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove ${tag}`}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
              <Input
                id="request-tags"
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault()
                    addTag(event.currentTarget.value.replace(/,$/, ""))
                  }
                }}
                onBlur={(event) => {
                  addTag(event.currentTarget.value)
                }}
                placeholder="Type a tag, then press Enter"
              />
            </div>
          </div>

          <DialogFooter className="border-t border-slate-200 bg-slate-50 px-5 py-4 sm:justify-between dark:border-slate-800 dark:bg-slate-950">
            {editingId ? (
              <Button variant="ghost" className="text-rose-600 hover:text-rose-700" onClick={() => void deleteRequest()} disabled={isSaving}>
                <Trash2 /> Delete
              </Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)} disabled={isSaving}>Cancel</Button>
              <Button size="sm" onClick={() => void saveRequest()} disabled={isSaving} className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white">
                {isSaving ? <Loader2 className="animate-spin" /> : <Check />}
                {editingId ? "Save changes" : "Create request"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
