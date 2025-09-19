"use client"

import React, { useState } from "react"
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
import { useRouter, useSearchParams } from "next/navigation"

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

type AppointmentApiResponse = {
  id: string | number
  appointmentDate?: string
  appointment_date?: string
  startTime?: string
  start_time?: string
  consultationType?: string
  consultation_type?: string
  status?: string
  videoRoom?: string
  video_room?: string
  providerId?: string
  provider_id?: string
  providerFirstName?: string
  provider_first_name?: string
  providerLastName?: string
  provider_last_name?: string
  provider_name?: string
  provider?: { name?: string; specialization?: string }
  provider_specialization?: string
  providerSpecialization?: string
  specialization?: string
  speciality?: string
  department?: string
}

type AppointmentType = "video" | "phone" | "chat" | "emergency" | "person"

type ProviderDetails = { name: string; specialty?: string }

const normalizeConsultationType = (value?: string | null): AppointmentType => {
  const raw = (value || "").toUpperCase()
  switch (raw) {
    case "VIDEO":
      return "video"
    case "AUDIO":
      return "phone"
    case "CHAT":
      return "chat"
    case "EMERGENCY":
      return "emergency"
    default:
      return "person"
  }
}

export function AppointmentBooking() {
  const { state } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [symptoms, setSymptoms] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [previous, setPrevious] = useState<any[]>([])
  const [showPrevious, setShowPrevious] = useState(false)
  const [upcoming, setUpcoming] = useState<AppointmentApiResponse[]>([])
  const [recommendedDept, setRecommendedDept] = useState<string>("")
  const [firstAid, setFirstAid] = useState<string>("")
  const [providerMap, setProviderMap] = useState<Record<string, ProviderDetails>>({})

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      try {
        const all = await apiGet<AppointmentApiResponse[]>(`/appointments/patient/${state.user.id}/all`)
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
          map[String(pid)] = { name, specialty }
        }
        setProviderMap(map)
      } catch (error) {
        console.error("Failed to load upcoming appointments", error)
      }
    }
    load()
  }, [state.user?.id])

  // Deep-link handling: prefill department/doctor and advance to step 3
  useEffect(() => {
    // We pass these to the child MultiStep component via props,
    // which will advance steps accordingly.
  }, [searchParams])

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
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : ""
      toast({ title: "AI analysis failed", description: message, variant: "destructive" })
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
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Please try again."
      toast({ title: "Failed to cancel", description: message, variant: "destructive" })
    }
  }

  const handleToggleAppointmentView = () => setShowPrevious((v) => !v)

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-8">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="mb-6 justify-center items-center flex flex-col pt-1"
        >
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-700">
            Manage Appointments
          </h1>
          <p className="text-gray-600 mt-2">Book, reschedule or cancel your consultations</p>
        </motion.div>

      <Tabs defaultValue="book" className="space-y-8">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="bg-gradient-to-r from-white to-blue-50/30 rounded-2xl border border-gray-100/60 p-1.5 shadow-lg shadow-blue-100/20 backdrop-blur-sm">
          <TabsList className="grid w-full grid-cols-2 bg-gray-50/70 p-1.5 h-auto rounded-xl">
            <TabsTrigger 
              value="book" 
              className="rounded-xl py-3.5 transition-all duration-300 hover:bg-white/80 data-[state=active]:bg-gradient-to-r data-[state=active]:from-white data-[state=active]:to-blue-50/60 data-[state=active]:text-blue-700 data-[state=active]:shadow-md data-[state=active]:shadow-blue-200/50">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2.5">
                <div className="relative">
                  <div className="absolute -inset-1 rounded-full bg-blue-100/50 opacity-0 group-hover:opacity-100 data-[state=active]:opacity-100 transition-opacity duration-300"></div>
                  <Plus className="w-5 h-5 relative" />
                </div>
                <span className="font-medium">Book New Appointment</span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="upcoming" 
              className="rounded-xl py-3.5 transition-all duration-300 hover:bg-white/80 data-[state=active]:bg-gradient-to-r data-[state=active]:from-white data-[state=active]:to-green-50/60 data-[state=active]:text-green-700 data-[state=active]:shadow-md data-[state=active]:shadow-green-200/50">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-2.5">
                <div className="relative">
                  <div className="absolute -inset-1 rounded-full bg-green-100/50 opacity-0 group-hover:opacity-100 data-[state=active]:opacity-100 transition-opacity duration-300"></div>
                  <CalendarIcon className="w-5 h-5 relative" />
                </div>
                <span className="font-medium">Upcoming Appointments</span>
              </div>
            </TabsTrigger>
        </TabsList>
        </motion.div>

        <TabsContent value="book" className="space-y-8 focus-visible:outline-none focus-visible:ring-0">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Card className="shadow-xl border border-gray-100/50 overflow-hidden rounded-3xl bg-white/70 backdrop-blur-sm transform hover:translate-y-[-2px] transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-blue-50/80 to-indigo-50/80 border-b border-gray-100/80 pt-8 pb-6">
                <div className="flex items-center gap-5 mb-2">
                  <div className="bg-white p-3 rounded-xl shadow-lg border border-blue-100/70 ring-4 ring-blue-50 rotate-3 transform hover:rotate-6 transition-all duration-500">
                    <Brain className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-bold text-gray-900 bg-clip-text text-transparent bg-gradient-to-br from-blue-900 to-indigo-700">AI Doctor Matching</CardTitle>
                    <CardDescription className="text-gray-700 mt-1.5">Describe your symptoms for personalized doctor recommendations</CardDescription>
                  </div>
                </div>
            </CardHeader>
              <CardContent className="p-8 space-y-6 bg-gradient-to-b from-white to-blue-50/30">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <Label htmlFor="symptoms" className="text-lg font-semibold text-gray-800">What symptoms are you experiencing?</Label>
                    <div className="flex items-center">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-9 w-9 p-0 rounded-full hover:bg-blue-50 hover:text-blue-600 transition-colors duration-300"
                          >
                            <HelpCircle className="h-4 w-4 text-gray-400" />
                          </Button>
                  </div>
                  </div>
                  <Textarea 
                    id="symptoms" 
                    placeholder="e.g., Chest pain for 2 days, shortness of breath, worse on exercise..." 
                    value={symptoms} 
                    onChange={(e) => setSymptoms(e.target.value)} 
                    className="min-h-[140px] resize-none bg-white/90 border-gray-200 focus:border-blue-300 focus:ring-blue-200 text-base rounded-xl shadow-inner p-4 transition-all duration-300 focus:shadow-blue-100" 
                  />
              </motion.div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="flex justify-center pt-2"
                >
                  <Button 
                    onClick={handleSymptomAnalysis} 
                    disabled={!symptoms.trim() || isAnalyzing} 
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-10 py-6 h-auto rounded-xl shadow-lg shadow-blue-300/30 text-base font-medium transition-all duration-300 hover:shadow-xl hover:shadow-blue-300/40 hover:translate-y-[-2px] disabled:opacity-70 disabled:shadow-none disabled:hover:translate-y-0"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                        <span>Analyzing Your Symptoms...</span>
                      </>
                    ) : (
                      <>
                        <Brain className="w-5 h-5 mr-3" />
                        <span>Find Matching Doctors</span>
                      </>
                    )}
                  </Button>
                </motion.div>
            </CardContent>
          </Card>
          </motion.div>

          <MultiStepAppointmentBooking 
            prefillDepartment={(searchParams.get('department') || recommendedDept || undefined) as string | undefined}
            prefillDoctorId={(searchParams.get('providerId') || undefined) as string | undefined}
            prefillConsultationId={(searchParams.get('consultationId') || undefined) as string | undefined}
            triageFirstAid={firstAid || undefined}
          />
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-8 focus-visible:outline-none focus-visible:ring-0">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card className="shadow-xl border border-gray-100/50 overflow-hidden rounded-3xl bg-white/70 backdrop-blur-sm transform hover:translate-y-[-2px] transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-green-50/80 via-emerald-50/50 to-teal-50/60 border-b border-gray-100/80 pt-8 pb-6">
                  <div className="flex items-center gap-5">
                    <div className="bg-white p-3 rounded-xl shadow-lg border border-green-100/70 ring-4 ring-green-50/80 -rotate-3 transform hover:rotate-0 transition-all duration-500">
                      <CalendarIcon className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-br from-green-900 to-emerald-700">
                        {showPrevious ? "Previous Appointments" : "Your Appointments"}
                      </CardTitle>
                      <CardDescription className="text-green-700 mt-1.5">
                        {showPrevious 
                          ? "View your past consultations" 
                          : "Manage your scheduled consultations"
                        }
                      </CardDescription>
                    </div>
                  </div>
              </CardHeader>
              
              <CardContent className="p-6 bg-gradient-to-b from-white to-green-50/30">
                {(showPrevious ? previous : upcoming).length > 0 ? (
                  <div className="space-y-6">
                    {(showPrevious ? previous : upcoming).map((appointment, index) => {
                      const dateStr = (appointment as any).appointment_date || (appointment as any).appointmentDate || ""
                      const timeStr = (appointment as any).start_time || (appointment as any).startTime || ""
                      const typeUpper = ((appointment as any).consultation_type || (appointment as any).consultationType || "").toString().toUpperCase()
                      const typeNorm = normalizeConsultationType((appointment as any).consultation_type || (appointment as any).consultationType)
                      const statusLower = ((appointment as any).status || '').toString().toLowerCase()
                      const providerId = (appointment as any).provider_id || (appointment as any).providerId
                      const provider = providerId ? providerMap[String(providerId)] : undefined
                      const nameFallbackCombined = [
                        (appointment as any).providerFirstName || (appointment as any).provider_first_name,
                        (appointment as any).providerLastName || (appointment as any).provider_last_name,
                      ].filter(Boolean).join(" ")
                      const derivedNameRaw = (appointment as any).provider_name || (appointment as any).provider?.name || nameFallbackCombined
                      const displayName = (provider?.name || (derivedNameRaw || "").toString().trim() || "Provider")
                      const derivedSpecialty = (appointment as any).provider_specialization || (appointment as any).provider?.specialization || (appointment as any).providerSpecialization || (appointment as any).specialization || (appointment as any).department || (appointment as any).speciality
                      const displaySpecialty = provider?.specialty || derivedSpecialty
                      const prettyDate = dateStr ? format(new Date(`${dateStr}T00:00:00`), "MMM dd, yyyy") : ""
                      const prettyTime = timeStr ? timeStr.toString().slice(0, 5) : ""
                      const channel = (appointment as any).video_room || (appointment as any).videoRoom
                      return (
                          <motion.div 
                          key={appointment.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: index * 0.05 }}
                          whileHover={{ translateY: -4 }}
                          className="border border-gray-100/80 rounded-2xl overflow-hidden shadow-md hover:shadow-lg hover:border-green-200/80 transition-all duration-300 bg-white/90"
                        >
                          <div className="flex flex-col sm:flex-row">
                            {/* Left side - Doctor info */}
                            <div className="p-5 flex-1">
                              <div className="flex items-start gap-4">
                                <Avatar className="h-14 w-14 rounded-xl border-2 border-gray-100 shadow-lg ring-4 ring-green-50/50">
                                  <AvatarFallback className="bg-gradient-to-br from-green-100 to-teal-200 text-green-700 text-xl font-semibold">
                                    {(displayName || "?").split(" ").map((n: string) => n[0]).join("")}
                                  </AvatarFallback>
                                </Avatar>
                                
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-lg text-gray-900">{displayName}</h3>
                                    <Badge className="bg-blue-50/90 text-blue-700 border border-blue-200 hover:bg-blue-100/90 shadow-sm px-2.5 py-1 text-xs font-medium">
                                      {typeUpper || "VIDEO"}
                                    </Badge>
                                  </div>
                                  {displaySpecialty && (
                                    <div className="text-xs text-gray-600">{displaySpecialty}</div>
                                  )}
                                  <p className="text-sm text-gray-600">{(appointment as any).notes || 'No additional notes'}</p>
                                  
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
                                    <div className="flex items-center gap-1.5 bg-gray-50/80 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-gray-100/60 hover:bg-gray-100/80 transition-colors duration-200">
                                      <CalendarIcon className="w-3.5 h-3.5 text-gray-600" />
                                      <span className="text-xs font-medium text-gray-700">{prettyDate}</span>
                                    </div>
                                    
                                    <div className="flex items-center gap-1.5 bg-gray-50/80 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-gray-100/60 hover:bg-gray-100/80 transition-colors duration-200">
                                      <Clock className="w-3.5 h-3.5 text-gray-600" />
                                      <span className="text-xs font-medium text-gray-700">{timeStr}</span>
                                    </div>
                                    
                                    <div className={cn(
                                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full shadow-sm border transition-colors duration-200",
                                      typeUpper === "VIDEO" ? "bg-blue-50/80 text-blue-700 border-blue-100/70 hover:bg-blue-100/80" :
                                      typeUpper === "AUDIO" ? "bg-green-50/80 text-green-700 border-green-100/70 hover:bg-green-100/80" :
                                      typeUpper === "CHAT" ? "bg-purple-50/80 text-purple-700 border-purple-100/70 hover:bg-purple-100/80" :
                                      typeUpper === "EMERGENCY" ? "bg-red-50/80 text-red-700 border-red-100/70 hover:bg-red-100/80" :
                                      "bg-gray-50/80 text-gray-700 border-gray-100/70 hover:bg-gray-100/80"
                                    )}>
                                      {typeUpper === "VIDEO" && <Video className="w-3.5 h-3.5" />}
                                      {typeUpper === "AUDIO" && <Phone className="w-3.5 h-3.5" />}
                                      {typeUpper === "CHAT" && <MessageSquare className="w-3.5 h-3.5" />}
                                      {typeUpper === "EMERGENCY" && <AlertTriangle className="w-3.5 h-3.5" />}
                                      <span className="text-xs font-medium capitalize">{(typeUpper || '').toString().toLowerCase()}</span>
                                    </div>
                                    
                                    <Badge 
                                      variant={((appointment as any).status || '').toString() === "CONFIRMED" ? "outline" : "secondary"} 
                                      className={cn(
                                        "px-3 py-1.5 text-xs font-medium shadow-sm",
                                        showPrevious 
                                          ? "bg-gray-50/80 text-gray-700 border-gray-200/80"
                                          : ((appointment as any).status || '').toString() === "CONFIRMED" 
                                            ? "bg-green-50/80 text-green-700 border-green-200/80" 
                                            : "bg-amber-50/80 text-amber-700 border-amber-200/80"
                                      )}
                                    >
                                      {showPrevious ? "Completed" : ((appointment as any).status || '').toString()}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Right side - Status/Action */}
                            {showPrevious ? (
                              <div className={cn(
                                "px-5 py-4 sm:w-[180px] flex sm:flex-col items-center justify-between sm:justify-center sm:gap-3 border-t sm:border-t-0 sm:border-l border-gray-100",
                                "bg-gradient-to-b from-gray-50/50 to-gray-50/80 backdrop-blur-sm"
                              )}>
                                <div className="flex flex-col items-center">
                                  <div className="w-10 h-10 rounded-full flex items-center justify-center mb-2 bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600 shadow-md">
                                    <CheckCircle className="w-5 h-5" />
                                  </div>
                                  <span className="text-sm font-medium text-gray-700 capitalize">Completed</span>
                                </div>
                                <div className="sm:text-center">
                                  <p className="text-xs text-gray-500">
                                    {dateStr ? Math.ceil((new Date().getTime() - new Date(`${dateStr}T00:00:00`).getTime()) / (1000 * 60 * 60 * 24)) : 0} days ago
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="px-5 py-4 sm:w-[200px] flex items-center justify-center border-t sm:border-t-0 sm:border-l border-gray-100 bg-gradient-to-b from-gray-50/50 to-gray-50/80 backdrop-blur-sm">
                                <TooltipProvider>
                                  <div className="flex items-center gap-2">
                                    <AppointmentQR
                                      id={String(appointment.id)}
                                      doctor={displayName}
                                      specialty={displaySpecialty}
                                      date={prettyDate}
                                      time={prettyTime}
                                      type={typeNorm}
                                      status={statusLower}
                                      iconOnly
                                      tooltipLabel="Show QR"
                                    />
                                    {channel && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button 
                                            size="icon" 
                                            className={cn(
                                              "shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105",
                                              typeUpper === 'VIDEO' ? 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:shadow-blue-200/50' :
                                              typeUpper === 'AUDIO' ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 hover:shadow-green-200/50' :
                                              typeUpper === 'CHAT' ? 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 hover:shadow-purple-200/50' :
                                              'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:shadow-blue-200/50'
                                            )}
                                            onClick={() => handleJoinConsultation(channel)}
                                          >
                                            {typeUpper === 'VIDEO' && <Video className="w-4 h-4" />}
                                            {typeUpper === 'AUDIO' && <Phone className="w-4 h-4" />}
                                            {typeUpper === 'CHAT' && <MessageSquare className="w-4 h-4" />}
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>{typeUpper === 'CHAT' ? 'Start Chat' : (typeUpper === 'AUDIO' ? 'Join Audio Call' : 'Join Video Call')}</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    )}
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button 
                                          size="icon" 
                                          variant="destructive" 
                                          className="shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                                          onClick={() => handleCancelAppointment(String(appointment.id))}
                                        >
                                          <span className="sr-only">Cancel</span>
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
                            )}
                          </div>
                          
                          {/* Action buttons (previous only) */}
                          {showPrevious && (
                            <div className="flex flex-wrap gap-2 p-4 bg-gradient-to-r from-gray-50/60 to-gray-100/30 backdrop-blur-sm border-t border-gray-100/80">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="rounded-lg border-gray-200 text-blue-600 hover:text-blue-700 hover:bg-blue-50 hover:border-blue-200 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-1px]"
                              >
                                <MessageSquare className="w-4 h-4 mr-2" />
                                View Details
                              </Button>
                            </div>
                          )}
                        </motion.div>
                      )
                    })}
                  </div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center py-16 border border-dashed border-gray-200 rounded-2xl bg-gradient-to-br from-gray-50/60 to-gray-100/30 backdrop-blur-sm shadow-inner">
                    <motion.div
                      animate={{ rotate: [0, -5, 5, -5, 5, 0] }}
                      transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                    >
                      <CalendarIcon className="w-16 h-16 text-gray-300 mx-auto drop-shadow-md" />
                    </motion.div>
                    <h3 className="text-xl font-semibold text-gray-700 mt-6">
                      {showPrevious ? "No Previous Appointments" : "No Upcoming Appointments"}
                    </h3>
                    <p className="text-gray-500 mt-3 max-w-sm mx-auto">
                      {showPrevious 
                        ? "You don't have any past appointments to display." 
                        : "You don't have any scheduled appointments. Book a consultation with a doctor."
                      }
                    </p>
                    {!showPrevious && (
                      <Button className="mt-8 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 rounded-xl shadow-md hover:shadow-lg shadow-green-200/40 hover:shadow-green-300/50 transition-all duration-300 hover:translate-y-[-2px] font-medium">
                        <Plus className="w-4 h-4 mr-2" />
                        Book New Appointment
                      </Button>
                    )}
                  </motion.div>
                )}
              </CardContent>
              
              <CardFooter className="bg-gradient-to-b from-gray-50/80 to-gray-100/40 border-t border-gray-100/80 backdrop-blur-sm p-5 flex justify-between items-center">
                <p className="text-sm text-gray-500">
                  Showing {(showPrevious ? previous : upcoming).length} {showPrevious ? "previous" : "upcoming"} appointments
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-gray-600 hover:text-gray-900 border-gray-200 shadow-sm hover:shadow hover:bg-white transition-all duration-300 rounded-lg hover:border-gray-300"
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
    </>
  )
}
