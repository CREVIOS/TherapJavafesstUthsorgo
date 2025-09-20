"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { motion } from "framer-motion"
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
  Info,
  RefreshCw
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
  getTodaysMedicationSchedule,
  markMedicationTaken,
  markMedicationMissed,
  getAdherenceStats,
  getTodaysMedicationLog,
  getMissedMedications,
} from "@/lib/api"
import type { MedicationReminder, MedicationResponse, MedicationTakenLog, AdherenceStats } from "@/lib/api"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { TimePicker } from "@/components/ui/time-picker"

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
  const [reminderOpenFor, setReminderOpenFor] = useState<MedicationVM | null>(null)
  const [reminderDateTime, setReminderDateTime] = useState<string>("")
  const [reminderTimeOfDay, setReminderTimeOfDay] = useState<string>("morning")
  const [reminderDaysOfWeek, setReminderDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6, 7])
  const [savingReminder, setSavingReminder] = useState(false)
  const [medReminders, setMedReminders] = useState<MedicationReminder[]>([])
  const [loadingReminders, setLoadingReminders] = useState(false)
  const [medicationLogs, setMedicationLogs] = useState<MedicationTakenLog[]>([])
  const [adherenceStats, setAdherenceStats] = useState<AdherenceStats | null>(null)
  const [loadingLogs, setLoadingLogs] = useState(false)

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
    const loadTodaysSchedule = async () => {
      if (!state.user?.id) return
      try {
        const reminders = await getTodaysMedicationSchedule(state.user.id)
        const items = reminders.map(reminder => ({
          time: reminder.scheduledTime ? 
            (reminder.scheduledTime.includes('T') ? 
              reminder.scheduledTime.split('T')[1].slice(0, 5) : 
              reminder.scheduledTime.slice(0, 5)) : '--:--',
          medication: reminder.medication?.medicationName || 'Unknown Medication',
          status: 'pending' as const,
          timeOfDay: reminder.timeOfDay || 'custom',
          reminderId: reminder.id,
          active: reminder.reminderActive
        }))
        
        if (items.length === 0) {
          // Fallback to derived schedule from medication times if no reminders
          const derived: Array<{ time: string; medication: string; status: "pending"|"taken"; timeOfDay?: string }> = []
          medications.forEach(m => {
            const push = (t?: string, timeOfDay?: string) => {
              if (!t) return
              const fmt = t.length === 5 ? t : t.slice(0,5)
              derived.push({ 
                time: fmt, 
                medication: `${m.name} ${m.dosage}`, 
                status: 'pending' as const,
                timeOfDay: timeOfDay || 'custom'
              })
            }
            push(m.morningTime, 'morning')
            push(m.afternoonTime, 'afternoon')
            push(m.nightTime, 'night')
            
            // If no specific times are set, add a default entry
            if (!m.morningTime && !m.afternoonTime && !m.nightTime) {
              derived.push({
                time: '08:00',
                medication: `${m.name} ${m.dosage}`,
                status: 'pending' as const,
                timeOfDay: 'morning'
              })
            }
          })
          derived.sort((a, b) => a.time.localeCompare(b.time))
          setTodaySchedule(derived)
        } else {
          setTodaySchedule(items)
        }
      } catch (error) {
        console.error("Failed to load today's medication schedule", error)
        // Fallback to derived schedule on error
        const derived: Array<{ time: string; medication: string; status: "pending"|"taken"; timeOfDay?: string }> = []
        medications.forEach(m => {
          const push = (t?: string, timeOfDay?: string) => {
            if (!t) return
            const fmt = t.length === 5 ? t : t.slice(0,5)
            derived.push({ 
              time: fmt, 
              medication: `${m.name} ${m.dosage}`, 
              status: 'pending' as const,
              timeOfDay: timeOfDay || 'custom'
            })
          }
          push(m.morningTime, 'morning')
          push(m.afternoonTime, 'afternoon')
          push(m.nightTime, 'night')
          
          if (!m.morningTime && !m.afternoonTime && !m.nightTime) {
            derived.push({
              time: '08:00',
              medication: `${m.name} ${m.dosage}`,
              status: 'pending' as const,
              timeOfDay: 'morning'
            })
          }
        })
        derived.sort((a, b) => a.time.localeCompare(b.time))
        setTodaySchedule(derived)
      }
    }
    loadTodaysSchedule()
  }, [state.user?.id, medications])

  const refreshRemindersForMedication = useCallback(
    async (medicationId: string) => {
      if (!state.user?.id) return
      setLoadingReminders(true)
      try {
        console.log("Fetching reminders for medication:", medicationId, "patient:", state.user.id)
        const list = await listRemindersByMedication(state.user.id, medicationId)
        console.log("Received reminders:", list)
        setMedReminders(list)
      } catch (error) {
        console.error("Failed to refresh reminders", error)
        setError("Failed to load reminders")
      } finally {
        setLoadingReminders(false)
      }
    },
    [state.user?.id]
  )

  useEffect(() => {
    if (!reminderOpenFor?.id) return
    refreshRemindersForMedication(reminderOpenFor.id)
  }, [refreshRemindersForMedication, reminderOpenFor?.id])

  const loadMedicationLogs = useCallback(async () => {
    if (!state.user?.id) return
    setLoadingLogs(true)
    try {
      const [logs, stats, reminders] = await Promise.all([
        getTodaysMedicationLog(state.user.id),
        getAdherenceStats(state.user.id),
        listMedicationReminders(state.user.id, new Date().toISOString(), new Date().toISOString())
      ])
      setMedicationLogs(logs)
      setAdherenceStats(stats)
      setMedReminders(reminders)
    } catch (error) {
      console.error("Failed to load medication logs", error)
      setError("Failed to load medication logs")
    } finally {
      setLoadingLogs(false)
    }
  }, [state.user?.id])

  const handleMarkTaken = useCallback(async (reminderId: string) => {
    if (!state.user?.id) return
    try {
      await markMedicationTaken(state.user.id, reminderId)
      await loadMedicationLogs() // Refresh logs
    } catch (error) {
      console.error("Failed to mark medication as taken", error)
      setError("Failed to mark medication as taken")
    }
  }, [state.user?.id, loadMedicationLogs])

  const handleMarkMissed = useCallback(async (reminderId: string) => {
    if (!state.user?.id) return
    try {
      await markMedicationMissed(state.user.id, reminderId)
      await loadMedicationLogs() // Refresh logs
    } catch (error) {
      console.error("Failed to mark medication as missed", error)
      setError("Failed to mark medication as missed")
    }
  }, [state.user?.id, loadMedicationLogs])

  useEffect(() => {
    loadMedicationLogs()
  }, [loadMedicationLogs])

  // Real-time updates - refresh medication logs every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadMedicationLogs()
    }, 30000) // 30 seconds

    return () => clearInterval(interval)
  }, [loadMedicationLogs])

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
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-gradient-to-r from-blue-50 to-teal-50 p-6 rounded-xl border border-blue-100 shadow-sm">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden>
          <div className="absolute -top-24 -left-24 h-56 w-56 rounded-full blur-3xl bg-teal-200/40" />
          <div className="absolute -bottom-28 -right-20 h-72 w-72 rounded-full blur-3xl bg-blue-200/40" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-teal-600">My Medications</h1>
          <p className="text-gray-600">Manage your prescriptions and track adherence</p>
        </div>
        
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
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="space-y-3"
        >
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-600" />
            Health Alerts
          </h2>
          {healthAlerts.map((alert, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.1 * index }}
            >
              <Alert 
                className={`${getAlertStyle(alert.type)} border shadow-md hover:shadow-lg transition-shadow duration-300`}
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
                          className="text-xs animate-pulse"
                        >
                          {med}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Alert>
            </motion.div>
          ))}
        </motion.div>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-blue-50 to-teal-50 p-1 rounded-xl">
          <TabsTrigger value="overview" className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-md transition-all duration-300">
            <Pill className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="schedule" className="data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-md transition-all duration-300">
            <Clock className="w-4 h-4 mr-2" />
            Today&apos;s Schedule
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Search */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="relative max-w-md"
          >
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search medications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 border-blue-200 focus:border-blue-400 shadow-sm hover:shadow transition-all"
            />
          </motion.div>

          {/* Medications Grid */}
          <div className="grid gap-4">
            {loading && (
              <div className="grid gap-6">
                {[1,2,3].map((i) => (
                  <Card key={i} className="overflow-hidden border-blue-100 shadow-sm">
                    <CardHeader className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-5/6" />
                      <Skeleton className="h-32 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            {!loading && filteredMedications.map((medication, index) => (
              <motion.div
                key={medication.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                whileHover={{ y: -5 }}
              >
                <Card className="group overflow-hidden border-blue-100 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 py-0 bg-gradient-to-br from-white to-blue-50 hover:ring-1 hover:ring-blue-200">
                <CardHeader className="py-3 bg-gradient-to-r from-blue-50 to-teal-50 border-b border-blue-100">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-teal-500 rounded-lg flex items-center justify-center shadow-md transition-transform duration-300 group-hover:rotate-6">
                        <Pill className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <CardTitle 
                          className="text-xl cursor-pointer hover:text-blue-600 transition-colors" 
                          onClick={() => setReminderOpenFor(medication)}
                        >
                          {medication.name}
                        </CardTitle>
                        <CardDescription className="text-base">
                          {medication.dosage} • {medication.frequency}
                        </CardDescription>
                      </div>
                    </div>
                    {/* Header actions */}
                    <div className="flex items-center gap-2">
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        {getStatusBadge(medication.status)}
                      </motion.div>
                      <Button variant="outline" size="sm" className="shadow-sm hover:shadow transition-all border-blue-200 hover:bg-blue-50">
                        <Info className="w-4 h-4 mr-2" />
                        Details
                      </Button>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Toggle
                              pressed={reminderOpenFor?.id === medication.id}
                              onPressedChange={(pressed) => {
                                if (pressed) {
                                  setReminderOpenFor(medication)
                                } else {
                                  setReminderOpenFor(null)
                                  setReminderDateTime("")
                                }
                              }}
                              className="h-8 px-3 border border-yellow-200 text-yellow-700 bg-gradient-to-r from-amber-50 to-yellow-50 data-[state=on]:from-blue-600 data-[state=on]:to-teal-600 data-[state=on]:text-white shadow-sm hover:shadow transition-all"
                              aria-label="Toggle reminders"
                            >
                              <Bell className="w-4 h-4 mr-1" />
                              <span className="text-xs">Reminders</span>
                            </Toggle>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Toggle reminder panel</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 p-4">
                  {/* Prescriber and Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm bg-white p-3 rounded-lg shadow-inner border border-blue-50">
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
                  <div className="p-3 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200 shadow-inner">
                    <p className="text-sm text-blue-800">
                      <strong>Instructions:</strong> {medication.instructions || 'Take as directed by your healthcare provider.'}
                    </p>
                  </div>

                  {/* Reminder Dialog */}
                  <Dialog
                      open={reminderOpenFor?.id === medication.id}
                      onOpenChange={(open) => {
                        if (!open) {
                          setReminderOpenFor(null)
                          setReminderDateTime("")
                          setReminderDaysOfWeek([1, 2, 3, 4, 5, 6, 7])
                        } else {
                          setReminderOpenFor(medication)
                        }
                      }}
                    >
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle className="text-xl font-semibold">Reminders for {medication.name}</DialogTitle>
                          <DialogDescription className="text-sm text-gray-600">View, add or disable reminders for this medication</DialogDescription>
                        </DialogHeader>
                        <Tabs defaultValue="list" className="space-y-4">
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="list">Existing Reminders</TabsTrigger>
                            <TabsTrigger value="add">Add Reminder</TabsTrigger>
                          </TabsList>
                          <TabsContent value="list" className="space-y-4">
                            {loadingReminders ? (
                              <div className="text-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                                <p className="text-sm text-gray-500 mt-2">Loading reminders...</p>
                              </div>
                            ) : medReminders.length > 0 ? (
                              <div className="space-y-3">
                                {medReminders.map((reminder) => (
                                  <div key={reminder.id} className="border rounded-lg p-4 bg-gray-50">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-4">
                                        <div className="flex flex-col items-center">
                                          <Badge className="bg-blue-100 text-blue-800 capitalize mb-1">{reminder.timeOfDay || 'custom'}</Badge>
                                          <div className="font-bold text-lg text-gray-800">
                                            {(() => {
                                              const timeStr = String(reminder.scheduledTime);
                                              // Handle different time formats
                                              if (timeStr.includes('T')) {
                                                return timeStr.split('T')[1].slice(0, 5);
                                              } else if (timeStr.includes(' ')) {
                                                return timeStr.split(' ')[1].slice(0, 5);
                                              } else {
                                                return timeStr.slice(0, 5);
                                              }
                                            })()}
                                          </div>
                                        </div>
                                        {reminder.daysOfWeek && reminder.daysOfWeek.length > 0 && (
                                          <div className="flex gap-1">
                                            {reminder.daysOfWeek.map(day => (
                                              <Badge key={day} variant="outline" className="text-xs bg-white text-gray-700 border-gray-300">
                                                {['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][day]}
                                              </Badge>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="bg-white hover:bg-gray-50"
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
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-center py-8 text-gray-500">No reminders yet</div>
                            )}
                            <div className="flex justify-end pt-4">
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
                          <TabsContent value="add" className="space-y-6">
                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Time</Label>
                              <TimePicker
                                value={reminderDateTime}
                                onChange={setReminderDateTime}
                                placeholder="Select time"
                                className="w-full"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="time-of-day" className="text-sm font-medium">Time of day</Label>
                              <Select value={reminderTimeOfDay} onValueChange={setReminderTimeOfDay}>
                                <SelectTrigger id="time-of-day" className="w-full">
                                  <SelectValue placeholder="Select time of day" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="morning">Morning</SelectItem>
                                  <SelectItem value="afternoon">Afternoon</SelectItem>
                                  <SelectItem value="night">Night</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Days of week</Label>
                              <div className="grid grid-cols-7 gap-2">
                                {[
                                  { value: 1, label: 'Mon' },
                                  { value: 2, label: 'Tue' },
                                  { value: 3, label: 'Wed' },
                                  { value: 4, label: 'Thu' },
                                  { value: 5, label: 'Fri' },
                                  { value: 6, label: 'Sat' },
                                  { value: 7, label: 'Sun' }
                                ].map(day => (
                                  <Toggle
                                    key={day.value}
                                    pressed={reminderDaysOfWeek.includes(day.value)}
                                    onPressedChange={(pressed) => {
                                      console.log("Toggle pressed:", day.label, "pressed:", pressed, "current days:", reminderDaysOfWeek)
                                      if (pressed) {
                                        const newDays = [...reminderDaysOfWeek, day.value]
                                        console.log("Adding day, new days:", newDays)
                                        setReminderDaysOfWeek(newDays)
                                      } else {
                                        const newDays = reminderDaysOfWeek.filter(d => d !== day.value)
                                        console.log("Removing day, new days:", newDays)
                                        setReminderDaysOfWeek(newDays)
                                      }
                                    }}
                                    className={`w-full ${
                                      reminderDaysOfWeek.includes(day.value)
                                        ? 'bg-blue-600 text-white hover:bg-blue-700' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                  >
                                    {day.label}
                                  </Toggle>
                                ))}
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button 
                                variant="outline" 
                                onClick={() => {
                                  setReminderDateTime("")
                                  setReminderDaysOfWeek([1, 2, 3, 4, 5, 6, 7])
                                  setReminderTimeOfDay("morning")
                                }}
                                className="hover:bg-gray-50"
                              >
                                Reset
                              </Button>
                              <Button 
                                disabled={!reminderDateTime || savingReminder || reminderDaysOfWeek.length === 0} 
                                onClick={async () => {
                                  if (!state.user?.id || !reminderOpenFor) return
                                  setSavingReminder(true)
                                  try {
                                    // TimePicker returns time in HH:MM format
                                    const timeStr = reminderDateTime
                                    if (!timeStr) {
                                      console.error("No time selected")
                                      return
                                    }
                                    
                                    // Use time directly as LocalTime format (HH:mm:ss)
                                    const timeWithSeconds = timeStr.includes(':') && timeStr.split(':').length === 2 
                                      ? `${timeStr}:00` 
                                      : timeStr
                                    
                                    await createMedicationReminder(state.user.id, {
                                      medicationId: reminderOpenFor.id,
                                      scheduledTime: timeWithSeconds,
                                      timeOfDay: reminderTimeOfDay,
                                      reminderActive: true,
                                      daysOfWeek: reminderDaysOfWeek,
                                    })
                                    await refreshRemindersForMedication(reminderOpenFor.id)
                                    setReminderDateTime("")
                                    setReminderDaysOfWeek([1, 2, 3, 4, 5, 6, 7])
                                    setReminderTimeOfDay("morning")
                                  } finally {
                                    setSavingReminder(false)
                                  }
                                }}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                {savingReminder ? "Saving..." : "Save Reminder"}
                              </Button>
                            </div>
                          </TabsContent>
                        </Tabs>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => { 
                            setReminderOpenFor(null); 
                            setReminderDateTime(""); 
                            setReminderDaysOfWeek([1, 2, 3, 4, 5, 6, 7]);
                          }}>Close</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                </CardContent>
              </Card>
              </motion.div>
            ))}
            {!loading && filteredMedications.length === 0 && (
              <Card className="overflow-hidden border-blue-100 shadow-sm">
                <CardContent className="p-8 text-center space-y-2 bg-gradient-to-br from-white to-blue-50">
                  <div className="mx-auto w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shadow">
                    <Pill className="w-6 h-6" />
                  </div>
                  <div className="text-lg font-medium">No medications found</div>
                  <div className="text-sm text-gray-600">Try adjusting your search or add a new medication.</div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-6">
            <Card className="shadow-lg border-blue-100 overflow-hidden">
            <CardHeader className="py-2.5 bg-gradient-to-r from-blue-50 to-teal-50 border-b border-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600 animate-pulse" />
                    Today&apos;s Medication Schedule
                  </CardTitle>
                  <CardDescription className="text-sm">Track your daily medication intake</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadMedicationLogs}
                  disabled={loadingLogs}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingLogs ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              {/* Adherence Stats */}
              {adherenceStats && 
               typeof adherenceStats.adherencePercentage === 'number' && 
               typeof adherenceStats.takenCount === 'number' && 
               typeof adherenceStats.totalCount === 'number' && (
                <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">Adherence Rate</h3>
                      <p className="text-sm text-gray-600">Last 30 days</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600">
                        {adherenceStats.adherencePercentage.toFixed(1)}%
                      </div>
                      <div className="text-sm text-gray-600">
                        {adherenceStats.takenCount} of {adherenceStats.totalCount} doses
                      </div>
                    </div>
                  </div>
                  <Progress 
                    value={adherenceStats.adherencePercentage} 
                    className="mt-2 h-2"
                  />
                </div>
              )}

              <ScrollArea className="h-[400px] pr-4">
              {loadingLogs ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-sm text-gray-500 mt-2">Loading medication logs...</p>
                </div>
              ) : medicationLogs.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-500 mb-4">No medication logs found for today</div>
                  <div className="text-sm text-gray-400 mb-4">
                    Medication logs are created automatically when you have active reminders.
                  </div>
                </div>
              ) : (
                ['morning','afternoon','night'].map(section => {
                  const sectionLogs = medicationLogs.filter(log => {
                    // Find the corresponding reminder to get time of day
                    const reminder = medReminders.find(r => r.id === log.reminderId)
                    return reminder?.timeOfDay === section
                  })
                  return (
                  <div key={section}>
                    <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-50/70 to-teal-50/70 backdrop-blur text-sm font-semibold text-gray-700 mb-2 capitalize px-2 py-1 rounded">{section}</div>
                    <div className="space-y-3">
                      {sectionLogs.map((log) => {
                        const reminder = medReminders.find(r => r.id === log.reminderId)
                        const medication = medications.find(m => m.id === reminder?.medicationId)
                        return (
                        <div key={log.id} className="group flex items-center justify-between p-3 border rounded-lg bg-white/50 hover:bg-white shadow-sm hover:shadow-md transition-all duration-300 border-blue-100">
                          <div className="flex items-center gap-4">
                            <div className="text-center min-w-[80px]">
                              <div className="font-bold text-gray-700">
                                {reminder?.scheduledTime ? 
                                  (() => {
                                    const timeStr = String(reminder.scheduledTime);
                                    return timeStr.includes('T') ? timeStr.split('T')[1].slice(0, 5) : timeStr.slice(0, 5);
                                  })() : '--:--'
                                }
                              </div>
                            </div>
                            <div>
                              <div className="font-medium">
                                {medication?.name || log.medication?.medicationName || 'Unknown Medication'}
                              </div>
                              <div className="text-sm text-gray-600">
                                {medication?.dosage || log.medication?.dosage || ''}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {log.wasTaken ? (
                              <Badge className="bg-green-100 text-green-800">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Taken
                              </Badge>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Badge className="bg-yellow-100 text-yellow-800">
                                  <Clock className="w-3 h-3 mr-1" />
                                  Pending
                                </Badge>
                                <Button
                                  size="sm"
                                  onClick={() => handleMarkTaken(log.reminderId)}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                  Mark Taken
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleMarkMissed(log.reminderId)}
                                  className="border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  Mark Missed
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                        )
                      })}
                      {sectionLogs.length === 0 && (
                        <div className="text-sm text-gray-500">No {section} doses</div>
                      )}
                    </div>
                  </div>
                  )
                })
              )}
                </ScrollArea>
              </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  )
}
