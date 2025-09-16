"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, Brain, Calendar as CalendarIcon, HelpCircle, Plus, RefreshCw, Video, X, Phone, MessageSquare, AlertTriangle, CheckCircle, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/auth-context"
import { apiGet, cancelAppointment } from "@/lib/api"
import { useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { MultiStepAppointmentBooking } from "./multi-step-appointment-booking"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
  const [previous, setPrevious] = useState<any[]>([])
  const [showPrevious, setShowPrevious] = useState(false)
  const [recommendedDept, setRecommendedDept] = useState<string>("")
  const [firstAid, setFirstAid] = useState<string>("")
  const [providerMap, setProviderMap] = useState<Record<string, { name: string; specialty?: string }>>({})

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      try {
        const all = await apiGet<any[]>(`/appointments/patient/${state.user.id}/all`)
        const today = new Date()
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
        const upcomingList: any[] = []
        const previousList: any[] = []
        for (const a of all || []) {
          const dateStr = a.appointment_date || a.appointmentDate
          const aptDate = dateStr ? new Date(`${dateStr}T00:00:00`) : null
          const isUpcoming = aptDate ? aptDate >= startOfToday : false
          if (isUpcoming) upcomingList.push(a)
          else previousList.push(a)
        }
        const byAsc = (a: any, b: any) => new Date((a.appointment_date || a.appointmentDate) + 'T' + (a.start_time || a.startTime)).getTime() - new Date((b.appointment_date || b.appointmentDate) + 'T' + (b.start_time || b.startTime)).getTime()
        const byDesc = (a: any, b: any) => -byAsc(a, b)
        setUpcoming(upcomingList.sort(byAsc))
        setPrevious(previousList.sort(byDesc))
        // Build a provider map from embedded appointment fields to avoid extra API calls
        const map: Record<string, { name: string; specialty?: string }> = {}
        for (const a of all || []) {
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
      setPrevious((prev) => prev.filter((a) => String(a.id) !== String(appointmentId)))
    } catch (e: any) {
      toast({ title: "Failed to cancel", description: e?.message || "Please try again.", variant: "destructive" })
    }
  }

  const handleToggleAppointmentView = () => setShowPrevious((v) => !v)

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
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card className="shadow-sm border border-gray-100 overflow-hidden rounded-xl">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-2 rounded-lg shadow-sm border border-green-100">
                      <CalendarIcon className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <CardTitle className="text-xl text-green-900">
                        {showPrevious ? "Previous Appointments" : "Your Appointments"}
                      </CardTitle>
                      <CardDescription className="text-green-700">
                        {showPrevious 
                          ? "View your past consultations" 
                          : "Manage your scheduled consultations"
                        }
                      </CardDescription>
                    </div>
                  </div>
              </CardHeader>
              
              <CardContent className="p-4">
                {(showPrevious ? previous : upcoming).length > 0 ? (
                  <div className="space-y-6">
                    {(showPrevious ? previous : upcoming).map((appointment) => (
                      <div 
                        key={appointment.id} 
                        className="border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:border-green-100 transition-all duration-200"
                      >
                        <div className="flex flex-col sm:flex-row">
                          {/* Left side - Doctor info */}
                          <div className="p-4 flex-1">
                            <div className="flex items-start gap-4">
                              <Avatar className="h-12 w-12 rounded-xl border-2 border-gray-100 shadow-sm">
                                <AvatarFallback className="bg-gradient-to-br from-green-100 to-green-200 text-green-700 text-lg font-medium">
                                  {(providerMap[(appointment.provider_id || appointment.providerId) as string]?.name || "?")
                                    .split(" ").map((n: string) => n[0]).join("")}
                                </AvatarFallback>
                              </Avatar>
                              
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold text-gray-900">{providerMap[(appointment.provider_id || appointment.providerId) as string]?.name || appointment.provider_name || "Provider"}</h3>
                                  <Badge className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-50">
                                    {(appointment.consultation_type || appointment.consultationType || "VIDEO").toString()}
                                  </Badge>
                                </div>
                                
                                <p className="text-sm text-gray-600">{appointment.notes || 'No additional notes'}</p>
                                
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
                                  <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full">
                                    <CalendarIcon className="w-3.5 h-3.5 text-gray-500" />
                                    <span className="text-xs font-medium text-gray-700">
                                      {format(new Date(appointment.appointment_date || appointment.appointmentDate), "MMM dd, yyyy")}
                                    </span>
                                  </div>
                                  
                                  <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full">
                                    <Clock className="w-3.5 h-3.5 text-gray-500" />
                                    <span className="text-xs font-medium text-gray-700">{appointment.start_time || appointment.startTime}</span>
                                  </div>
                                  
                                  <div className={cn(
                                    "flex items-center gap-1.5 px-2.5 py-1 rounded-full",
                                    (appointment.consultation_type || appointment.consultationType) === "VIDEO" ? "bg-blue-50 text-blue-700" :
                                    (appointment.consultation_type || appointment.consultationType) === "AUDIO" ? "bg-green-50 text-green-700" :
                                    (appointment.consultation_type || appointment.consultationType) === "CHAT" ? "bg-purple-50 text-purple-700" :
                                    (appointment.consultation_type || appointment.consultationType) === "EMERGENCY" ? "bg-red-50 text-red-700" :
                                    "bg-gray-50 text-gray-700"
                                  )}>
                                    {(appointment.consultation_type || appointment.consultationType) === "VIDEO" && <Video className="w-3.5 h-3.5" />}
                                    {(appointment.consultation_type || appointment.consultationType) === "AUDIO" && <Phone className="w-3.5 h-3.5" />}
                                    {(appointment.consultation_type || appointment.consultationType) === "CHAT" && <MessageSquare className="w-3.5 h-3.5" />}
                                    {(appointment.consultation_type || appointment.consultationType) === "EMERGENCY" && <AlertTriangle className="w-3.5 h-3.5" />}
                                    <span className="text-xs font-medium capitalize">{(appointment.consultation_type || appointment.consultationType || '').toString().toLowerCase()}</span>
                                  </div>
                                  
                                  <Badge variant={(appointment.status || '').toString() === "CONFIRMED" ? "outline" : "secondary"} className={cn(
                                    showPrevious 
                                      ? "bg-gray-50 text-gray-700 border-gray-200"
                                      : (appointment.status || '').toString() === "CONFIRMED" 
                                        ? "bg-green-50 text-green-700 border-green-200" 
                                        : "bg-amber-50 text-amber-700 border-amber-200"
                                  )}>
                                    {showPrevious ? "Completed" : (appointment.status || '').toString()}
                                  </Badge>
                                </div>
                                
                                {!showPrevious && (
                                  <div className="mt-3">
                                    <Button size="sm" variant="outline" className="rounded-lg border-red-200 text-red-600 hover:text-red-700 hover:bg-red-50 hover:border-red-300" onClick={() => handleCancelAppointment(String(appointment.id))}>
                                      <X className="w-4 h-4 mr-2" />
                                      Cancel Appointment
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          {/* Right side - Status/Action */}
                          {showPrevious ? (
                            <div className={cn(
                              "px-4 py-3 sm:w-[160px] flex sm:flex-col items-center justify-between sm:justify-center sm:gap-2 border-t sm:border-t-0 sm:border-l border-gray-100",
                              "bg-gray-50/30"
                            )}>
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center mb-1 bg-gray-100 text-gray-600">
                                  <CheckCircle className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-medium text-gray-600 capitalize">Completed</span>
                              </div>
                              <div className="sm:text-center">
                                <p className="text-xs text-gray-500">
                                  {Math.ceil((new Date().getTime() - new Date(appointment.appointment_date || appointment.appointmentDate).getTime()) / (1000 * 60 * 60 * 24))} days ago
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="px-4 py-3 sm:w-[180px] flex items-center justify-center border-t sm:border-t-0 sm:border-l border-gray-100">
                              {(() => {
                                const type = (appointment.consultation_type || appointment.consultationType || '').toString().toUpperCase()
                                const channel = appointment.video_room || appointment.videoRoom
                                if (!channel) {
                                  return <div className="text-xs text-gray-500">Preparing...</div>
                                }
                                const btnClasses = cn(
                                  "w-full rounded-lg shadow-sm",
                                  type === 'VIDEO' ? 'bg-blue-600 hover:bg-blue-700' :
                                  type === 'AUDIO' ? 'bg-green-600 hover:bg-green-700' :
                                  type === 'CHAT' ? 'bg-purple-600 hover:bg-purple-700' :
                                  'bg-blue-600 hover:bg-blue-700'
                                )
                                const label = type === 'CHAT' ? 'Start Chat' : 'Join Call'
                                return (
                                  <Button size="sm" className={btnClasses} onClick={() => handleJoinConsultation(channel)}>
                                    {label}
                                  </Button>
                                )
                              })()}
                            </div>
                          )}
                        </div>
                        
                        {/* Action buttons (previous only) */}
                        {showPrevious && (
                          <div className="flex flex-wrap gap-2 p-3 bg-gray-50/50 border-t border-gray-100">
                            <Button size="sm" variant="outline" className="rounded-lg border-gray-200 text-blue-600 hover:text-blue-700 hover:bg-blue-50 hover:border-blue-200">
                              <MessageSquare className="w-4 h-4 mr-2" />
                              View Details
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                    <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto" />
                    <h3 className="text-lg font-medium text-gray-700 mt-4">
                      {showPrevious ? "No Previous Appointments" : "No Upcoming Appointments"}
                    </h3>
                    <p className="text-gray-500 mt-2 max-w-sm mx-auto">
                      {showPrevious 
                        ? "You don't have any past appointments to display." 
                        : "You don't have any scheduled appointments. Book a consultation with a doctor."
                      }
                    </p>
                    {!showPrevious && (
                      <Button className="mt-6 bg-green-600 hover:bg-green-700 rounded-lg shadow-sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Book New Appointment
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
              
              <CardFooter className="bg-gray-50/50 border-t border-gray-100 p-4 flex justify-between items-center">
                <p className="text-sm text-gray-500">
                  Showing {(showPrevious ? previous : upcoming).length} {showPrevious ? "previous" : "upcoming"} appointments
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-gray-600 hover:text-gray-900 border-gray-200"
                  onClick={handleToggleAppointmentView}
                >
                  {showPrevious ? "Upcoming Appointments" : "Previous Appointments"}
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
