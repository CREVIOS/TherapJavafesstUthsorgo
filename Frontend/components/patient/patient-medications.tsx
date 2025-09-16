"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  listPatientMedications,
  listMedicationReminders,
  createMedicationReminder,
  bulkDisableMedicationReminders,
  listRemindersByMedication,
  toggleMedicationReminder,
  deleteMedicationReminder,
} from "@/lib/api"
import type { MedicationReminder, MedicationResponse } from "@/lib/api"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

type PrescriberRef = { name?: string } | string | null | undefined

type MedicationDTO = MedicationResponse & {
  medication_name?: string
  prescribed_by?: PrescriberRef
  prescribedBy?: PrescriberRef
  start_date?: string
  end_date?: string | null
  is_active?: boolean
  morning_time?: string
  afternoon_time?: string
  night_time?: string
  frequency_per_day?: number
  reminder_enabled?: boolean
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
  const [medReminders, setMedReminders] = useState<MedicationReminder[]>([])

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      setLoading(true)
      setError(null)
      try {
        const all = await listPatientMedications(state.user.id)
        const mappedAll: MedicationVM[] = (all ?? []).map((medication) => {
          const dto = medication as MedicationDTO
          const prescriber = dto.prescribedBy ?? dto.prescribed_by
          const prescriberName =
            typeof prescriber === "string"
              ? prescriber
              : prescriber?.name ?? "Provider"

          return {
            id: String(dto.id ?? crypto.randomUUID()),
            name: dto.medication_name ?? dto.medicationName ?? "Medication",
            dosage: dto.dosage,
            frequency: dto.frequency,
            prescribedBy: prescriberName,
            startDate: dto.start_date ?? dto.startDate,
            endDate: dto.end_date ?? dto.endDate,
            status: (dto.is_active ?? dto.isActive ?? true) ? "active" : "discontinued",
            adherence: undefined,
            sideEffects: [],
            interactions: [],
            nextRefill: undefined,
            pillsRemaining: undefined,
            instructions: dto.notes,
            morningTime: dto.morning_time ?? dto.morningTime,
            afternoonTime: dto.afternoon_time ?? dto.afternoonTime,
            nightTime: dto.night_time ?? dto.nightTime,
          }
        })
        setMedications(mappedAll.filter(m => m.status === 'active'))
        setInactiveMeds(mappedAll.filter(m => m.status !== 'active'))
      } catch (error: unknown) {
        console.error(error)
        setError(error instanceof Error ? error.message : "Failed to load medications")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [state.user?.id])

  const [todaySchedule, setTodaySchedule] = useState<Array<{ time: string; medication: string; status: "pending" | "taken"; timeOfDay?: string | null; active?: boolean }>>([])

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
        const items = reminders.map((reminder) => {
          const medId = reminder.medicationId || reminder.medication?.id
          const medName = medications.find((m) => m.id === String(medId))?.name || "Medication"
          const timeStr = reminder.scheduledTime ? String(reminder.scheduledTime).slice(0, 5) : ""
          return {
            time: timeStr,
            medication: medName,
            status: 'pending' as const,
            timeOfDay: reminder.timeOfDay ?? null,
            active: reminder.reminderActive !== false,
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
      } catch (error) {
        console.error("Failed to load medication reminders", error)
      }
    }
    loadReminders()
  }, [state.user?.id, medications])

  const refreshRemindersForMedication = useCallback(
    async (medicationId: string) => {
      if (!state.user?.id) return
      try {
        const list = await listRemindersByMedication(state.user.id, medicationId)
        setMedReminders(list)
      } catch (error) {
        console.error("Failed to refresh reminders", error)
      }
    },
    [state.user?.id]
  )

  useEffect(() => {
    if (!reminderOpenFor?.id) return
    refreshRemindersForMedication(reminderOpenFor.id)
  }, [refreshRemindersForMedication, reminderOpenFor?.id])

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
          <TabsTrigger value="schedule">Today&apos;s Schedule</TabsTrigger>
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
                    <Dialog
                      open={reminderOpenFor?.id === medication.id}
                      onOpenChange={(open) => {
                        if (!open) {
                          setReminderOpenFor(null)
                          setReminderDateTime("")
                        } else {
                          setReminderOpenFor(medication)
                        }
                      }}
                    >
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
                                {medReminders.map((reminder) => (
                                  <div key={reminder.id} className="flex items-center justify-between p-3">
                                    <div className="flex items-center gap-3">
                                      <Badge className="bg-gray-100 text-gray-800 capitalize">{reminder.timeOfDay || 'custom'}</Badge>
                                      <div className="font-medium">{String(reminder.scheduledTime).slice(0,5)}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={async () => {
                                          if (!state.user?.id) return
                                          const shouldActivate = reminder.reminderActive === false
                                          await toggleMedicationReminder(state.user.id, reminder.id, shouldActivate)
                                          refreshRemindersForMedication(medication.id)
                                        }}
                                      >
                                        {reminder.reminderActive !== false ? 'Deactivate' : 'Activate'}
                                      </Button>
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={async () => {
                                          if (!state.user?.id) return
                                          await deleteMedicationReminder(state.user.id, reminder.id)
                                          refreshRemindersForMedication(medication.id)
                                        }}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">No reminders yet</div>
                            )}
                            <div className="flex justify-end">
                              <Button
                                variant="destructive"
                                onClick={async () => {
                                  if (!state.user?.id || !reminderOpenFor) return
                                  await bulkDisableMedicationReminders(state.user.id, reminderOpenFor.id)
                                  refreshRemindersForMedication(reminderOpenFor.id)
                                }}
                              >
                                Disable All
                              </Button>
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
                                  await refreshRemindersForMedication(reminderOpenFor.id)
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
                Today&apos;s Medication Schedule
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
