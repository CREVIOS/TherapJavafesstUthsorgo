"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { useSearchParams } from "next/navigation"
import { Plus, Pencil, Trash2, Calendar as CalendarIcon, User, Search } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { 
  listPatientMedications, 
  createPatientMedication, 
  updatePatientMedication, 
  discontinuePatientMedication,
  getCompleteConsultationByAppointment,
  searchMeds
} from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

type Medication = {
  id: string
  medicationName: string
  dosage: string
  frequency: string
  startDate?: string
  endDate?: string | null
  isActive: boolean
  notes?: string
  prescribedBy?: string
  morningTime?: string
  afternoonTime?: string
  nightTime?: string
  frequencyPerDay?: number
  reminderEnabled?: boolean
}

export function DoctorMedicationsPanel({ consultationId }: { consultationId?: string }) {
  const params = useSearchParams()
  const { state } = useAuth()
  const patientId = params.get("patientId") || ""
  const [meds, setMeds] = useState<Medication[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Medication | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [startDate, setStartDate] = useState<Date>()
  const [endDate, setEndDate] = useState<Date>()
  const [form, setForm] = useState({
    medicationName: "",
    dosage: "",
    frequency: "",
    startDate: "",
    endDate: "",
    notes: "",
    frequencyPerDay: 1,
  })

  const canSubmit = useMemo(() => {
    const name = (form?.medicationName || "").trim()
    const dosage = (form?.dosage || "").trim()
    const frequency = (form?.frequency || "").trim()
    return Boolean(name && dosage && frequency)
  }, [form])

  const load = async () => {
    if (!patientId) return
    setLoading(true)
    setError(null)
    try {
      const data = await listPatientMedications(patientId)
      // Normalize potential casing mismatches from API
      const normalized: Medication[] = (data as any[]).map((m: any) => ({
        id: m.id,
        medicationName: m.medicationName || m.medication_name || m.name || "",
        dosage: m.dosage || m.dose || "",
        frequency: m.frequency || m.freq || "",
        startDate: m.startDate || m.start_date || undefined,
        endDate: m.endDate ?? m.end_date ?? undefined,
        isActive: typeof m.isActive === 'boolean' ? m.isActive : Boolean(m.active ?? true),
        notes: m.notes,
        prescribedBy: m.prescribedBy || m.prescribed_by || undefined,
        morningTime: m.morningTime || m.morning_time,
        afternoonTime: m.afternoonTime || m.afternoon_time,
        nightTime: m.nightTime || m.night_time,
        frequencyPerDay: m.frequencyPerDay || m.frequency_per_day,
        reminderEnabled: typeof m.reminderEnabled === 'boolean' ? m.reminderEnabled : m.reminder_enabled,
      }))
      setMeds(normalized)
    } catch (e: any) {
      setError(e?.message || "Failed to load medications")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId])

  const resetForm = () => {
    setEditing(null)
    setStartDate(undefined)
    setEndDate(undefined)
    setForm({ medicationName: "", dosage: "", frequency: "", startDate: "", endDate: "", notes: "", frequencyPerDay: 1 })
  }

  const onCreate = async () => {
    if (!patientId || !canSubmit || !state.user?.id) return
    let consultationId: string | undefined = undefined
    try {
      const appointmentId = params.get("appointmentId") || ""
      if (appointmentId) {
        const complete = await getCompleteConsultationByAppointment(appointmentId)
        consultationId = complete?.consultation?.id
      }
    } catch {}
    const payload = {
      medicationName: form.medicationName,
      dosage: form.dosage,
      frequency: form.frequency,
      prescribedBy: state.user.id,
      consultationId,
      startDate: startDate ? format(startDate, "yyyy-MM-dd") : undefined,
      endDate: endDate ? format(endDate, "yyyy-MM-dd") : undefined,
      notes: form.notes || undefined,
      frequencyPerDay: form.frequencyPerDay,
    }
    await createPatientMedication(patientId, payload)
    setOpen(false)
    resetForm()
    await load()
  }

  const onUpdate = async () => {
    if (!patientId || !editing) return
    const payload: any = {
      medicationName: form.medicationName || undefined,
      dosage: form.dosage || undefined,
      frequency: form.frequency || undefined,
      startDate: startDate ? format(startDate, "yyyy-MM-dd") : undefined,
      endDate: endDate ? format(endDate, "yyyy-MM-dd") : undefined,
      notes: form.notes || undefined,
      frequencyPerDay: form.frequencyPerDay,
    }
    await updatePatientMedication(patientId, editing.id, payload)
    setOpen(false)
    resetForm()
    await load()
  }

  const onDiscontinue = async (m: Medication) => {
    if (!patientId || !m.id) return
    await discontinuePatientMedication(patientId, m.id)
    await load()
  }

  const openEdit = (m: Medication) => {
    setEditing(m)
    setForm({
      medicationName: m.medicationName,
      dosage: m.dosage,
      frequency: m.frequency,
      startDate: m.startDate || "",
      endDate: (m.endDate as string) || "",
      notes: m.notes || "",
      frequencyPerDay: m.frequencyPerDay || 1,
    })
    // Set date objects for calendar
    if (m.startDate) {
      setStartDate(new Date(m.startDate))
    }
    if (m.endDate) {
      setEndDate(new Date(m.endDate))
    }
    setOpen(true)
  }

  return (
    <TooltipProvider>
      <Card className="border border-gray-200 rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-medium text-gray-900">Current Medications</CardTitle>
            <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm() }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogTrigger asChild>
                    <Button size="icon" variant="outline" className="h-9 w-9 rounded-lg border-gray-200 hover:bg-blue-50 hover:border-blue-300">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Add medication</p>
                </TooltipContent>
              </Tooltip>
              <DialogContent className="rounded-xl max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-semibold text-gray-900">
                    {editing ? "Edit Medication" : "Add Medication"}
                  </DialogTitle>
                </DialogHeader>
                <div className="grid gap-5 py-2">
                  {/* Drug Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search medicines..."
                      value={searchTerm}
                      onChange={async (e) => {
                        const v = e.target.value
                        setSearchTerm(v)
                        if (!v || v.length < 2) { setSearchResults([]); return }
                        setSearching(true)
                        try {
                          const res = await searchMeds(v, 20)
                          setSearchResults(res.items || [])
                        } catch {
                          setSearchResults([])
                        } finally {
                          setSearching(false)
                        }
                      }}
                      className="pl-10 rounded-lg border-gray-200"
                    />
                  </div>
                  {searching && <div className="text-sm text-gray-500 px-1">Searching…</div>}
                  {!searching && searchResults.length > 0 && (
                    <div className="max-h-48 overflow-auto border border-gray-200 rounded-lg">
                      {searchResults.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="w-full text-left p-3 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition-colors"
                          onClick={() => {
                            setForm(f => ({
                              ...f,
                              medicationName: item.brand_name || item.generic_name || f.medicationName,
                              dosage: item.strength || f.dosage,
                              notes: item.generic?.indication || f.notes
                            }))
                            setSearchTerm("")
                            setSearchResults([])
                          }}
                        >
                          <div className="font-medium text-sm text-gray-900">{item.brand_name || item.generic_name}</div>
                          <div className="text-sm text-gray-600">{item.strength} {item.type ? `• ${item.type}` : ""}</div>
                        </button>
                      ))}
                    </div>
                  )}
                  
                  {/* Medication form */}
                  <div className="grid gap-2">
                    <Label className="text-sm font-medium text-gray-900">Medication Name</Label>
                    <Input 
                      value={form.medicationName} 
                      onChange={(e) => setForm(f => ({...f, medicationName: e.target.value}))}
                      className="rounded-lg border-gray-200"
                      placeholder="Enter medication name"
                    />
                  </div>
                  
                  <div className="grid gap-4 grid-cols-2">
                    <div className="grid gap-2">
                      <Label className="text-sm font-medium text-gray-900">Dosage</Label>
                      <Input 
                        value={form.dosage} 
                        onChange={(e) => setForm(f => ({...f, dosage: e.target.value}))}
                        className="rounded-lg border-gray-200"
                        placeholder="e.g., 500mg"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-sm font-medium text-gray-900">Frequency</Label>
                      <Input 
                        value={form.frequency} 
                        onChange={(e) => setForm(f => ({...f, frequency: e.target.value}))}
                        className="rounded-lg border-gray-200"
                        placeholder="e.g., Twice daily"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 grid-cols-2">
                    <div className="grid gap-2">
                      <Label className="text-sm font-medium text-gray-900">Start Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "justify-start text-left font-normal rounded-lg border-gray-200 hover:bg-gray-50",
                              !startDate && "text-gray-500"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {startDate ? format(startDate, "PPP") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 rounded-xl border-gray-200">
                          <Calendar
                            mode="single"
                            selected={startDate}
                            onSelect={setStartDate}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    
                    <div className="grid gap-2">
                      <Label className="text-sm font-medium text-gray-900">End Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "justify-start text-left font-normal rounded-lg border-gray-200 hover:bg-gray-50",
                              !endDate && "text-gray-500"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {endDate ? format(endDate, "PPP") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 rounded-xl border-gray-200">
                          <Calendar
                            mode="single"
                            selected={endDate}
                            onSelect={setEndDate}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label className="text-sm font-medium text-gray-900">Notes</Label>
                    <Input 
                      value={form.notes} 
                      onChange={(e) => setForm(f => ({...f, notes: e.target.value}))}
                      className="rounded-lg border-gray-200"
                      placeholder="Additional notes or instructions"
                    />
                  </div>
                  
                  <div className="grid gap-2">
                    <Label className="text-sm font-medium text-gray-900">Frequency Per Day</Label>
                    <Input 
                      type="number" 
                      min={1} 
                      max={3} 
                      value={String(form.frequencyPerDay)} 
                      onChange={(e) => setForm(f => ({...f, frequencyPerDay: Number(e.target.value || 1)}))}
                      className="rounded-lg border-gray-200"
                    />
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-4">
                    <Button 
                      variant="outline" 
                      onClick={() => { setOpen(false); resetForm() }}
                      className="rounded-lg border-gray-200 hover:bg-gray-50"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={editing ? onUpdate : onCreate} 
                      disabled={!canSubmit}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700"
                    >
                      {editing ? "Update" : "Create"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {error && (
            <div className="text-sm text-red-600 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}
          {loading ? (
            <div className="text-sm text-gray-600 py-8 text-center">Loading medications…</div>
          ) : meds.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-400 mb-2">No medications found</div>
              <div className="text-sm text-gray-500">Click the + button to add a medication</div>
            </div>
          ) : (
            <div className="space-y-3">
              {meds.map(m => (
                <div key={m.id} className="flex items-start justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 truncate">
                      {m.medicationName} <span className="text-gray-600 font-normal">{m.dosage}</span>
                    </div>
                    <div className="text-sm text-gray-600 mt-1">{m.frequency}</div>
                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" /> 
                        {m.startDate ? format(new Date(m.startDate), "MMM dd, yyyy") : "-"}
                      </span>
                      {m.prescribedBy && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" /> {m.prescribedBy}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs whitespace-nowrap rounded-full px-2 py-1",
                        m.isActive 
                          ? "text-green-700 border-green-200 bg-green-50" 
                          : "text-gray-700 border-gray-200 bg-gray-50"
                      )}
                    >
                      {m.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => openEdit(m)} 
                          className="h-8 w-8 p-0 rounded-lg hover:bg-blue-50"
                        >
                          <Pencil className="w-3 h-3" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Edit medication</p>
                      </TooltipContent>
                    </Tooltip>
                    {m.isActive && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => onDiscontinue(m)} 
                            className="h-8 w-8 p-0 rounded-lg border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Inactivate medication</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  )
}

export default DoctorMedicationsPanel