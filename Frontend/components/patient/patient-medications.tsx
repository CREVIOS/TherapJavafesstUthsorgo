"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Search,
  Pill,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Calendar,
  User,
  Bell,
  Activity,
  TrendingUp,
  Info
} from "lucide-react"

import { useAuth } from "@/contexts/auth-context"
import { apiGet, listPatientMedications, listMedicationReminders, createMedicationReminder, bulkDisableMedicationReminders, listRemindersByMedication, toggleMedicationReminder, deleteMedicationReminder } from "@/lib/api"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

type MedicationDTO = {
  id?: string
  medication_name?: string
  medicationName?: string
  dosage: string
  frequency?: string
  prescribed_by?: { name?: string } | string
  prescribedBy?: { name?: string } | string
  start_date?: string
  startDate?: string
  end_date?: string | null
  endDate?: string | null
  is_active?: boolean
  isActive?: boolean
  notes?: string
  morning_time?: string
  morningTime?: string
  afternoon_time?: string
  afternoonTime?: string
  night_time?: string
  nightTime?: string
  frequency_per_day?: number
  frequencyPerDay?: number
  reminder_enabled?: boolean
  reminderEnabled?: boolean
}

type MedicationVM = {
  id: string
  name: string
  dosage: string
  frequency?: string
  prescribedBy: string
  startDate?: string
  endDate?: string | null
  status: string
  adherence?: number
  sideEffects: string[]
  interactions: string[]
  nextRefill?: string
  pillsRemaining?: number
  instructions?: string
  morningTime?: string
  afternoonTime?: string
  nightTime?: string
}

export function PatientMedications() {
  const { state } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [medications, setMedications] = useState<MedicationVM[]>([])
  const [inactiveMeds, setInactiveMeds] = useState<MedicationVM[]>([])
  const [reminderOpenFor, setReminderOpenFor] = useState<MedicationVM | null>(null)
  const [reminderDateTime, setReminderDateTime] = useState<string>("")
  const [reminderTimeOfDay, setReminderTimeOfDay] = useState<string>("morning")
  const [savingReminder, setSavingReminder] = useState(false)
  const [medReminders, setMedReminders] = useState<any[]>([])

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      setLoading(true)
      setError(null)
      try {
        const all = await listPatientMedications(state.user.id)
        const raw = all as any as MedicationDTO[]
        const mappedAll: MedicationVM[] = raw.map((m) => ({
          id: String(m.id || crypto.randomUUID()),
          name: (m.medication_name ?? m.medicationName ?? "Medication") as string,
          dosage: m.dosage,
          frequency: m.frequency,
          prescribedBy:
            typeof (m.prescribed_by ?? m.prescribedBy) === "string"
              ? String(m.prescribed_by ?? m.prescribedBy)
              : (((m.prescribed_by as any)?.name ?? (m.prescribedBy as any)?.name) || "Provider"),
          startDate: (m.start_date ?? m.startDate) as string | undefined,
          endDate: (m.end_date ?? m.endDate) as string | undefined,
          status: (m.is_active ?? m.isActive ?? true) ? "active" : "discontinued",
          adherence: undefined,
          sideEffects: [],
          interactions: [],
          nextRefill: undefined,
          pillsRemaining: undefined,
          instructions: m.notes,
          morningTime: (m.morning_time ?? m.morningTime) as string | undefined,
          afternoonTime: (m.afternoon_time ?? m.afternoonTime) as string | undefined,
          nightTime: (m.night_time ?? m.nightTime) as string | undefined,
        }))
        setMedications(mappedAll.filter(m => m.status === 'active'))
        setInactiveMeds(mappedAll.filter(m => m.status !== 'active'))
      } catch (e: any) {
        console.error(e)
        setError(e?.message || "Failed to load medications")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [state.user?.id])

  const [todaySchedule, setTodaySchedule] = useState<Array<{ time: string; medication: string; status: "pending"|"taken"; timeOfDay?: string; active?: boolean }>>([])

  useEffect(() => {
    const loadReminders = async () => {
      if (!state.user?.id) return
      try {
        const offsetMinutes = new Date().getTimezoneOffset()
        const sign = offsetMinutes > 0 ? '-' : '+'
        const abs = Math.abs(offsetMinutes)
        const offH = String(Math.floor(abs/60)).padStart(2,'0')
        const offM = String(abs%60).padStart(2,'0')
        const tz = `${sign}${offH}:${offM}`
        const start = `00:00:00${tz}`
        const end = `23:59:59${tz}`
        const reminders = await listMedicationReminders(state.user.id, start, end)
        const items = reminders.map((r: any) => {
          const medId = r.medicationId || r.medication?.id
          const medName = medications.find(m => m.id === String(medId))?.name || 'Medication'
          const timeStr = r.scheduledTime ? String(r.scheduledTime).slice(0,5) : ''
          return {
            time: timeStr,
            medication: medName,
            status: 'pending' as const,
            timeOfDay: r.timeOfDay,
            active: r.reminderActive !== false
          }
        })
        if (items.length === 0) {
          const derived: Array<{ time: string; medication: string; status: "pending"|"taken" }> = []
          medications.forEach(m => {
            const push = (t?: string) => {
              if (!t) return
              const fmt = t.length === 5 ? t : t.slice(0,5)
              derived.push({ time: fmt, medication: `${m.name} ${m.dosage}`, status: 'pending' })
            }
            push(m.morningTime)
            push(m.afternoonTime)
            push(m.nightTime)
          })
          setTodaySchedule(derived)
        } else {
          // Include inactive reminders as requested; filter out only if medication inactive
          setTodaySchedule(items)
        }
      } catch {}
    }
    loadReminders()
  }, [state.user?.id, JSON.stringify(medications)])

  const healthAlerts = [
    {
      type: "warning",
      title: "Drug Interaction Alert",
      message:
        "Lisinopril and NSAIDs may increase risk of kidney problems. Consult your doctor before taking pain relievers.",
      medications: ["Lisinopril"],
    },
    {
      type: "error",
      title: "Missed Dose Alert",
      message: "You missed your evening Metformin dose yesterday. Take your next dose as scheduled.",
      medications: ["Metformin"],
    },
  ]

  const filteredMedications = useMemo(
    () =>
      medications.filter(
        (med) =>
          med.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          med.prescribedBy.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    [medications, searchTerm],
  )

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Active</Badge>
      case "paused":
        return <Badge className="bg-yellow-100 text-yellow-800">Paused</Badge>
      case "discontinued":
        return <Badge variant="destructive">Discontinued</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getAdherenceColor = (adherence: number) => {
    if (adherence >= 90) return "bg-green-500"
    if (adherence >= 70) return "bg-yellow-500"
    return "bg-red-500"
  }

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />
      case "error":
        return <XCircle className="w-4 h-4 text-red-600" />
      case "info":
        return <Info className="w-4 h-4 text-blue-600" />
      default:
        return <Bell className="w-4 h-4" />
    }
  }

  const getAlertStyle = (type: string) => {
    switch (type) {
      case "warning":
        return "border-yellow-200 bg-yellow-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "info":
        return "border-blue-200 bg-blue-50"
      default:
        return "border-gray-200 bg-gray-50"
    }
  }

  return (
    <div className="space-y-2">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">My Medications</h1>
          <p className="text-gray-600 mt-1">Manage your prescriptions and track adherence</p>

      </div>

      {/* Health Alerts */}
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <div className="flex items-start gap-3">
            <XCircle className="w-4 h-4 text-red-600" />
            <div>
              <AlertTitle className="font-medium">Failed to load</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </div>
          </div>
        </Alert>
      )}

      {healthAlerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-600" />
            Health Alerts
          </h2>
          {healthAlerts.map((alert, index) => (
            <Alert 
              key={index} 
              className={`${getAlertStyle(alert.type)} border shadow-sm`}
            >
              <div className="flex items-start gap-3">
                {getAlertIcon(alert.type)}
                <div className="flex-1">
                  <AlertTitle className="font-medium">{alert.title}</AlertTitle>
                  <AlertDescription>{alert.message}</AlertDescription>
                  <div className="flex gap-1 mt-2">
                    {alert.medications.map((med) => (
                      <Badge 
                        key={med} 
                        variant="outline" 
                        className="text-xs"
                      >
                        {med}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </Alert>
          ))}
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="schedule">Today's Schedule</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search medications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Medications Grid */}
          <div className="grid gap-6">
            {loading && <div className="text-gray-500">Loading medications...</div>}
            {!loading && filteredMedications.map((medication) => (
              <Card key={medication.id} className="hover:shadow-md transition-shadow py-0">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                        <Pill className="w-6 h-6 text-gray-600" />
                      </div>
                      <div>
                        <CardTitle className="text-xl cursor-pointer hover:underline" onClick={() => setReminderOpenFor(medication)}>{medication.name}</CardTitle>
                        <CardDescription className="text-base">
                          {medication.dosage} • {medication.frequency}
                        </CardDescription>
                      </div>
                    </div>
                    {/* Status + Reminder icon */}
                    <div className="flex items-center gap-2">
                    {getStatusBadge(medication.status)}
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button size="icon" variant="outline" className="h-8 w-8 bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100" onClick={() => setReminderOpenFor(medication)}>
                              <Bell className="w-4 h-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Add reminder</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Prescriber and Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">Prescribed by:</span>
                      <span className="font-medium">{medication.prescribedBy}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">Started:</span>
                      <span className="font-medium">{medication.startDate || "-"}</span>
                    </div>
                  </div>

                  {/* Adherence (optional) */}
                  {typeof medication.adherence === "number" && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Adherence Rate</span>
                        <span className="font-medium">{medication.adherence}%</span>
                      </div>
                      <Progress
                        value={medication.adherence}
                        className="h-2"
                        style={{
                          background: `linear-gradient(to right, ${getAdherenceColor(medication.adherence)} 0%, ${getAdherenceColor(medication.adherence)} ${medication.adherence}%, #e5e7eb ${medication.adherence}%, #e5e7eb 100%)`,
                        }}
                      />
                    </div>
                  )}

                  {/* Refill Info (optional) */}
                  {(medication.pillsRemaining || medication.nextRefill) && (
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium">Pills Remaining: {medication.pillsRemaining}</span>
                      </div>
                      <div className="text-sm text-gray-600">Next refill: {medication.nextRefill}</div>
                    </div>
                  )}

                  {/* Side Effects */}
                  {medication.sideEffects.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-gray-900">Possible Side Effects</h4>
                      <div className="flex flex-wrap gap-1">
                        {medication.sideEffects.map((effect) => (
                          <Badge
                            key={effect}
                            variant="outline"
                            className="text-xs"
                          >
                            {effect}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Drug Interactions */}
                  {medication.interactions.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-gray-900 flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                        Drug Interactions
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {medication.interactions.map((interaction) => (
                          <Badge
                            key={interaction}
                            variant="outline"
                            className="text-xs bg-red-50 text-red-800 border-red-200"
                          >
                            {interaction}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Instructions */}
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-800">
                      <strong>Instructions:</strong> {medication.instructions}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <Dialog open={reminderOpenFor?.id === medication.id} onOpenChange={async (o) => { if (!o) { setReminderOpenFor(null); setReminderDateTime("") } else { try { if (state.user?.id) { const list = await listRemindersByMedication(state.user.id, medication.id); setMedReminders(list as any) } } catch {} } }}>
                      {/* <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="flex-1 bg-transparent" onClick={() => setReminderOpenFor(medication)}>
                          <Bell className="w-4 h-4 mr-2" />
                          Add Reminder
                    </Button>
                      </DialogTrigger> */}
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reminders for {medication.name}</DialogTitle>
                          <DialogDescription>View, add or disable reminders for this medication</DialogDescription>
                        </DialogHeader>
                        <Tabs defaultValue="list" className="space-y-4">
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="list">Existing Reminders</TabsTrigger>
                            <TabsTrigger value="add">Add Reminder</TabsTrigger>
                          </TabsList>
                          <TabsContent value="list" className="space-y-4">
                            {medReminders.length > 0 ? (
                              <div className="border rounded-md divide-y">
                                {medReminders.map((r: any) => (
                                  <div key={r.id} className="flex items-center justify-between p-3">
                                    <div className="flex items-center gap-3">
                                      <Badge className="bg-gray-100 text-gray-800 capitalize">{r.timeOfDay || 'custom'}</Badge>
                                      <div className="font-medium">{String(r.scheduledTime).slice(0,5)}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Button variant="outline" size="sm" onClick={async () => { if (!state.user?.id) return; await toggleMedicationReminder(state.user.id, r.id, !(r.reminderActive !== false)); const list = await listRemindersByMedication(state.user.id, medication.id); setMedReminders(list as any) }}>{(r.reminderActive !== false) ? 'Deactivate' : 'Activate'}</Button>
                                      <Button variant="destructive" size="sm" onClick={async () => { if (!state.user?.id) return; await deleteMedicationReminder(state.user.id, r.id); const list = await listRemindersByMedication(state.user.id, medication.id); setMedReminders(list as any) }}>Delete</Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">No reminders yet</div>
                            )}
                            <div className="flex justify-end">
                              <Button variant="destructive" onClick={async () => { if (!state.user?.id || !reminderOpenFor) return; await bulkDisableMedicationReminders(state.user.id, reminderOpenFor.id); const list = await listRemindersByMedication(state.user.id, reminderOpenFor.id); setMedReminders(list as any) }}>Disable All</Button>
                            </div>
                          </TabsContent>
                          <TabsContent value="add" className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="reminder-time">Time</Label>
                              <Input id="reminder-time" type="time" value={reminderDateTime} onChange={(e) => setReminderDateTime(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="time-of-day">Time of day</Label>
                              <select id="time-of-day" className="w-full border rounded-md h-9 px-3" value={reminderTimeOfDay} onChange={(e) => setReminderTimeOfDay(e.target.value)}>
                                <option value="morning">Morning</option>
                                <option value="afternoon">Afternoon</option>
                                <option value="night">Night</option>
                              </select>
                            </div>
                            <div className="flex justify-end">
                              <Button disabled={!reminderDateTime || savingReminder} onClick={async () => {
                                if (!state.user?.id || !reminderOpenFor) return
                                setSavingReminder(true)
                                try {
                                  const t = reminderDateTime
                                  const hhmm = t.length === 5 ? `${t}:00` : t
                                  const offsetMinutes = new Date().getTimezoneOffset()
                                  const sign = offsetMinutes > 0 ? '-' : '+'
                                  const abs = Math.abs(offsetMinutes)
                                  const offH = String(Math.floor(abs/60)).padStart(2,'0')
                                  const offM = String(abs%60).padStart(2,'0')
                                  const timeWithTz = `${hhmm}${sign}${offH}:${offM}`
                                  await createMedicationReminder(state.user.id, {
                                    medicationId: reminderOpenFor.id,
                                    scheduledTime: timeWithTz,
                                    timeOfDay: reminderTimeOfDay,
                                    reminderActive: true,
                                  })
                                  if (state.user?.id) { const list = await listRemindersByMedication(state.user.id, reminderOpenFor.id); setMedReminders(list as any) }
                                  setReminderDateTime("")
                                } finally {
                                  setSavingReminder(false)
                                }
                              }}>Save Reminder</Button>
                            </div>
                          </TabsContent>
                        </Tabs>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => { setReminderOpenFor(null); setReminderDateTime("") }}>Close</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Today's Medication Schedule
              </CardTitle>
              <CardDescription className="text-sm">Track your daily medication intake</CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-6">
              {['morning','afternoon','night'].map(section => (
                <div key={section}>
                  <div className="text-sm font-semibold text-gray-700 mb-2 capitalize">{section}</div>
                  <div className="space-y-3">
                    {todaySchedule.filter(i => (i.timeOfDay || 'custom') === section).map((item, index) => (
                      <div key={`${section}-${index}`} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[80px]">
                        <div className="font-bold text-gray-700">{item.time}</div>
                      </div>
                      <div>
                        <div className="font-medium">{item.medication}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.status === "taken" ? (
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Taken
                        </Badge>
                      ) : (
                        <Badge className="bg-yellow-100 text-yellow-800">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
                    {todaySchedule.filter(i => (i.timeOfDay || 'custom') === section).length === 0 && (
                      <div className="text-sm text-gray-500">No {section} doses</div>
                    )}
                  </div>
              </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Medication History
              </CardTitle>
              <CardDescription className="text-sm">Inactive and discontinued medications</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {inactiveMeds.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No inactive medications</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {inactiveMeds.map((m) => (
                    <div key={m.id} className="p-4 border rounded-lg flex items-center justify-between">
                      <div>
                        <div className="font-medium">{m.name}</div>
                        <div className="text-sm text-gray-600">{m.dosage} • {m.frequency}</div>
                      </div>
                      <Badge variant="destructive">Discontinued</Badge>
                    </div>
                  ))}
              </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
