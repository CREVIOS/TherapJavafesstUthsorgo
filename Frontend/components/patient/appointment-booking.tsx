"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, Brain, Calendar as CalendarIcon, HelpCircle, Plus, RefreshCw, Video } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/auth-context"
import { apiGet, cancelAppointment } from "@/lib/api"
import { useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { MultiStepAppointmentBooking } from "./multi-step-appointment-booking"
import AppointmentQR from "@/components/ui/qr-code"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { format } from "date-fns"
import { useRouter } from "next/navigation"

const AI_BASE_URL = (process.env.NEXT_PUBLIC_AI_SERVICE_URL || "https://uthsorgo-ai.onrender.com") as string

type TriageResponse = {
  department: string
  first_aid?: string
  links?: { title?: string; url: string }[]
}

type Provider = {
  id: string
  name: string
  specialization?: string
  experienceYears?: number
  verified?: boolean
}

type ProviderPage = {
  content: Provider[]
}

export function AppointmentBooking() {
  const { state } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [symptoms, setSymptoms] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [upcoming, setUpcoming] = useState<any[]>([])
  const [recommendedDept, setRecommendedDept] = useState<string>("")
  const [firstAid, setFirstAid] = useState<string>("")
  const [providerMap, setProviderMap] = useState<Record<string, { name: string; specialty?: string }>>({})

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      try {
        const appts = await apiGet<any[]>(`/appointments/patient/${state.user.id}/upcoming`)
        setUpcoming(appts || [])
        // Build a provider map from embedded appointment fields to avoid extra API calls
        const map: Record<string, { name: string; specialty?: string }> = {}
        for (const a of appts || []) {
          const pid = a.providerId || a.provider_id
          if (!pid) continue
          const nameCombined = [a.providerFirstName || a.provider_first_name, a.providerLastName || a.provider_last_name]
            .filter(Boolean)
            .join(" ")
          const embeddedName = a.provider_name || a.provider?.name || nameCombined
          const cleanedName = (embeddedName || "").toString().trim()
          const name = cleanedName.length > 0 ? cleanedName : "Provider"
          const specialty = a.provider_specialization || a.provider?.specialization || a.providerSpecialization || a.specialization || a.department || a.speciality
          map[pid] = { name, specialty }
        }
        setProviderMap(map)
      } catch {}
    }
    load()
  }, [state.user?.id])

  const handleSymptomAnalysis = async () => {
    if (!symptoms.trim()) return
    setIsAnalyzing(true)
    try {
      const res = await fetch(`${AI_BASE_URL}/triage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms }),
      })
      if (!res.ok) throw new Error(`AI triage failed: ${res.status}`)
      const data: TriageResponse = await res.json()
      const dept = (data.department || "").replace(/\(.*\)/, "").trim()
      setRecommendedDept(dept)
      setFirstAid(data.first_aid || "")
      // Optional: warm providers to improve UX of step 2
      if (dept) {
        try {
          await apiGet<ProviderPage>(`/providers?specialization=${encodeURIComponent(dept)}&size=1`)
        } catch {}
      }
    } catch (e: any) {
      toast({ title: "AI analysis failed", description: e?.message || "", variant: "destructive" })
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleJoinConsultation = (channelId?: string) => {
    if (!channelId) return
    router.push(`/consultation/${channelId}`)
  }

  const handleCancelAppointment = async (appointmentId: string) => {
    try {
      await cancelAppointment(String(appointmentId))
      toast({ title: "Appointment cancelled", description: "The appointment has been cancelled." })
      setUpcoming((prev) => prev.filter((a) => String(a.id) !== String(appointmentId)))
    } catch (e: any) {
      toast({ title: "Failed to cancel", description: e?.message || "Please try again.", variant: "destructive" })
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="mb-6 justify-center items-center flex flex-col pt-1">
        <h1 className="text-2xl font-bold text-gray-900">Manage Appointments</h1>
        <p className="text-gray-600 mt-1">Book, reschedule or cancel your consultations</p>
      </div>

      <Tabs defaultValue="book" className="space-y-8">
        <div className="bg-white rounded-xl border border-gray-100 p-1 shadow-sm">
          <TabsList className="grid w-full grid-cols-2 bg-gray-50/50 p-1 h-auto">
            <TabsTrigger value="book" className="rounded-lg py-3 data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2">
                <Plus className="w-4 h-4" />
                <span>Book New Appointment</span>
              </div>
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="rounded-lg py-3 data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2">
                <CalendarIcon className="w-4 h-4" />
                <span>Upcoming Appointments</span>
              </div>
            </TabsTrigger>
        </TabsList>
        </div>

        <TabsContent value="book" className="space-y-8 focus-visible:outline-none focus-visible:ring-0">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Card className="shadow-sm border border-gray-100 overflow-hidden rounded-xl">
              <CardHeader className="bg-gradient-to-r from-gray-50 to-blue-50 border-b border-gray-100">
                <div className="flex items-center gap-4 mb-2">
                  <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-200">
                    <Brain className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-900">AI Doctor Matching</CardTitle>
                    <CardDescription className="text-gray-700">Describe your symptoms for personalized doctor recommendations</CardDescription>
                  </div>
                </div>
            </CardHeader>
              <CardContent className="p-6 space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="symptoms" className="text-base font-medium text-gray-800">What symptoms are you experiencing?</Label>
                    <div className="flex items-center">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full">
                            <HelpCircle className="h-4 w-4 text-gray-400" />
                          </Button>
                  </div>
                  </div>
                  <Textarea id="symptoms" placeholder="e.g., Chest pain for 2 days, shortness of breath, worse on exercise..." value={symptoms} onChange={(e) => setSymptoms(e.target.value)} className="min-h-[120px] resize-none bg-white border-gray-200 focus:border-blue-200 focus:ring-blue-100 text-base" />
              </div>
                <div className="flex justify-center">
                  <Button onClick={handleSymptomAnalysis} disabled={!symptoms.trim() || isAnalyzing} className="bg-blue-600 hover:bg-blue-700 px-8 py-6 h-auto rounded-xl shadow-sm text-base">
                    {isAnalyzing ? (<><RefreshCw className="w-5 h-5 mr-2 animate-spin" /><span>Analyzing Your Symptoms...</span></>) : (<><Brain className="w-5 h-5 mr-2" /><span>Find Matching Doctors</span></>)}
              </Button>
                </div>
            </CardContent>
          </Card>
          </motion.div>

          <MultiStepAppointmentBooking prefillDepartment={recommendedDept || undefined} triageFirstAid={firstAid || undefined} />
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-8 focus-visible:outline-none focus-visible:ring-0">
            <Card className="overflow-hidden rounded-xl">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                    <div className="bg-white p-2 rounded-lg shadow-sm border border-green-100">
                      <CalendarIcon className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <CardTitle className="text-xl text-green-900">Your Appointments</CardTitle>
                    <CardDescription className="text-green-700">Manage your scheduled consultations</CardDescription>
                    </div>
                  </div>
                  {/* <Button variant="outline" size="sm" className="text-green-700 border-green-200 hover:bg-green-50 hover:text-green-800">
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    View Calendar
                  </Button> */}
                </div>
              </CardHeader>
              <CardContent className="p-6">
              {(recommendedDept || firstAid) && (
                <div className="mb-6 grid gap-3">
                  {recommendedDept && (
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-blue-50 text-blue-700 border border-blue-200">Department</Badge>
                      <span className="font-medium text-gray-800">{recommendedDept}</span>
                    </div>
                  )}
                  {firstAid && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      <div className="font-medium mb-1">Immediate First Aid</div>
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{firstAid}</pre>
                    </div>
                  )}
                  </div>
              )}
              {/* Upcoming appointments list */}
              {upcoming.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                    <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto" />
                    <h3 className="text-lg font-medium text-gray-700 mt-4">No Upcoming Appointments</h3>
                  <p className="text-gray-500 mt-2 max-w-sm mx-auto">You don't have any scheduled appointments. Book a consultation with a doctor.</p>
                    <Button className="mt-6 bg-green-600 hover:bg-green-700 rounded-lg shadow-sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Book New Appointment
                    </Button>
              </div>
                ) : (
                  <div className="space-y-4">
                    {upcoming.map((apt) => {
                      const dateStr = apt.appointmentDate || apt.appointment_date
                      const timeStr = apt.startTime || apt.start_time
                      const typeRaw = (apt.consultationType || apt.consultation_type || "VIDEO").toString().toUpperCase()
                      const statusRaw = (apt.status || "SCHEDULED").toString()
                      const providerId = apt.providerId || apt.provider_id
                      const provider = providerMap[providerId || ""]
                      const nameCombined = [apt.providerFirstName || apt.provider_first_name, apt.providerLastName || apt.provider_last_name]
                        .filter(Boolean)
                        .join(" ")
                      const derivedNameRaw = apt.provider_name || apt.provider?.name || nameCombined
                      const derivedNameClean = (derivedNameRaw || "").toString().trim()
                      const derivedName = derivedNameClean.length > 0 ? derivedNameClean : "Provider"
                      const derivedSpecialty = apt.provider_specialization || apt.provider?.specialization || apt.providerSpecialization || apt.specialization || apt.department || apt.speciality
                      const displayName = provider?.name || derivedName
                      const displaySpecialty = provider?.specialty || derivedSpecialty
                      const mappedType =
                        typeRaw === "VIDEO" ? "video" :
                        typeRaw === "AUDIO" ? "phone" :
                        typeRaw === "CHAT" ? "chat" :
                        typeRaw === "EMERGENCY" ? "emergency" :
                        "person"
                      const prettyDate = dateStr ? format(new Date(`${dateStr}T00:00:00`), "MMM dd, yyyy") : ""
                      const prettyTime = timeStr ? timeStr.toString().slice(0,5) : ""
                      const channel = apt.videoRoom || apt.video_room
                      return (
                        <div key={apt.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <div className="font-medium text-gray-900">{displayName}</div>
                              {displaySpecialty && (
                                <Badge variant="outline" className="text-green-700 border-green-200">{displaySpecialty}</Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-700">
                              {dateStr && timeStr
                                ? new Date(`${dateStr}T${timeStr}`).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                                : ""}
                            </div>
                          </div>
                          <TooltipProvider>
                            <div className="flex items-center gap-2">
                              <AppointmentQR
                                id={String(apt.id)}
                                doctor={displayName}
                                specialty={displaySpecialty}
                                date={prettyDate}
                                time={prettyTime}
                                type={mappedType as any}
                                status={statusRaw?.toString().toLowerCase()}
                                iconOnly
                                tooltipLabel="Show QR"
                              />
                              {mappedType === 'video' && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon" onClick={() => handleJoinConsultation(channel)} className="bg-green-600 hover:bg-green-700">
                                      <Video className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Join Video Call</p>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button size="icon" variant="destructive" onClick={() => handleCancelAppointment(String(apt.id))}>
                                    {/* Using an 'X' from lucide via CSS fallback: we'll keep text hidden for a11y */}
                                    <span className="sr-only">Cancel</span>
                                    {/* Simple cross via pseudo content not possible; prefer icon: use AlertCircle as red indicator */}
                                    <AlertCircle className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Cancel Appointment</p>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </TooltipProvider>
                        </div>
                      )
                    })}
                  </div>
                )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
