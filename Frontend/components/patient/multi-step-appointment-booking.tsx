"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Building2,
  Heart,
  Brain,
  Baby,
  Bone,
  Stethoscope,
  Search,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  UserRound,
  ChevronRight,
  ArrowLeft,
  Video,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
} from "lucide-react"
import { apiGet, apiPost } from "@/lib/api"
import { cn } from "@/lib/utils"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useDoctorAvailability } from "@/hooks/use-doctor-availability"
import { useProviderAvailableDates } from "@/hooks/use-provider-available-dates"
import { TimeSlotSelector } from "./time-slot-selector"
import { useAvailableTimeSlots } from "@/hooks/use-available-time-slots"
import { addDays, format, isAfter, isBefore, startOfToday } from "date-fns"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

interface ProviderItem {
  id: string
  name: string
  email: string
  phone?: string
  specialization: string
  location?: string
  experienceYears?: number
  verified?: boolean
}

// Get department icon based on name
const getDepartmentIcon = (dept: string) => {
  // Simple icon mapping based on department name
  const deptLower = dept.toLowerCase()
  if (deptLower.includes('cardio') || deptLower.includes('heart')) return <Heart className="h-5 w-5" />
  if (deptLower.includes('neuro') || deptLower.includes('brain')) return <Brain className="h-5 w-5" />
  if (deptLower.includes('pediatric') || deptLower.includes('child')) return <Baby className="h-5 w-5" />
  if (deptLower.includes('ortho') || deptLower.includes('bone')) return <Bone className="h-5 w-5" />
  if (deptLower.includes('derm') || deptLower.includes('skin')) return <UserRound className="h-5 w-5" />
  if (deptLower.includes('emergency') || deptLower.includes('urgent')) return <Building2 className="h-5 w-5" />
  return <Stethoscope className="h-5 w-5" />
}

// Get department color based on department index in the list
const getDepartmentColor = (dept: string, deptIndex: number) => {
  const colorSchemes = [
    "bg-red-100 text-red-700 border-red-200",
    "bg-purple-100 text-purple-700 border-purple-200",
    "bg-blue-100 text-blue-700 border-blue-200",
    "bg-green-100 text-green-700 border-green-200",
    "bg-yellow-100 text-yellow-700 border-yellow-200"
  ]
  return colorSchemes[deptIndex % colorSchemes.length]
}

// Get user initials for avatar
const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2)
}

// Generate a unique video room ID
const generateVideoRoomId = () => {
  return `room_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
}

type Step = 1 | 2 | 3

type MultiStepProps = {
  prefillDepartment?: string | null
  prefillDoctorId?: string | null
  prefillConsultationId?: string | null
  triageFirstAid?: string | null
}

export function MultiStepAppointmentBooking({ prefillDepartment, prefillDoctorId, prefillConsultationId, triageFirstAid }: MultiStepProps) {
  const { state } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [departments, setDepartments] = useState<string[]>([])
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null)
  const [providers, setProviders] = useState<ProviderItem[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<ProviderItem | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null)
  const { timeSlots: availableSlots } = useAvailableTimeSlots({ providerId: selectedDoctor?.id || null, selectedDate })
  const [consultationType, setConsultationType] = useState<string>("VIDEO")
  const [isBooking, setIsBooking] = useState(false)
  const [relatedConsultationId, setRelatedConsultationId] = useState<string | null>(prefillConsultationId || null)

  // Get doctor availability for the selected doctor
  const { availableWeekdays } = useDoctorAvailability(selectedDoctor?.id || null)
  const { hasDate: providerHasDate } = useProviderAvailableDates(selectedDoctor?.id || null, 30)

  // Load departments on component mount
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        // Get all providers to extract unique specializations
        const response = await apiGet<{content: ProviderItem[], totalElements: number}>("/providers?size=1000")
        const specializations = [...new Set(response.content.map(p => p.specialization).filter(Boolean))]
        setDepartments(specializations)
      } catch (error) {
        console.error("Failed to load departments:", error)
        setDepartments([])
      }
    }
    loadDepartments()
  }, [])

  // Load providers when department is selected
  useEffect(() => {
    const loadProviders = async () => {
      if (!selectedDepartment) return
      setLoading(true)
      try {
        const response = await apiGet<{content: ProviderItem[], totalElements: number}>(`/providers?specialization=${encodeURIComponent(selectedDepartment)}&size=100`)
        // Prefer verified and experienced providers
        const sorted = (response.content || []).slice().sort((a, b) => {
          const va = (a.verified ? 1 : 0)
          const vb = (b.verified ? 1 : 0)
          if (vb !== va) return vb - va
          const ea = a.experienceYears || 0
          const eb = b.experienceYears || 0
          return eb - ea
        })
        setProviders(sorted)
      } catch (error) {
        console.error("Failed to load providers:", error)
        setProviders([])
      } finally {
        setLoading(false)
      }
    }
    loadProviders()
  }, [selectedDepartment])

  // If triage provided a department, prefill and advance
  useEffect(() => {
    if (prefillDepartment && prefillDepartment !== selectedDepartment) {
      setSelectedDepartment(prefillDepartment)
      setSearchTerm("")
      setCurrentStep(2)
    }
  }, [prefillDepartment, selectedDepartment])

  // After providers load, optionally preselect doctor and advance to scheduling
  useEffect(() => {
    // If providerId is provided without department, infer department from provider result set
    if (!prefillDepartment && prefillDoctorId && providers.length > 0) {
      const preselected = providers.find(p => p.id === prefillDoctorId)
      if (preselected) {
        setSelectedDoctor(preselected)
        setSelectedDepartment(preselected.specialization)
        setCurrentStep(3)
        return
      }
    }

    if (!prefillDepartment) return
    if (currentStep === 2 && selectedDepartment === prefillDepartment && providers.length > 0) {
      const preselected = prefillDoctorId ? providers.find(p => p.id === prefillDoctorId) : providers[0]
      if (preselected) {
        setSelectedDoctor(preselected)
        setCurrentStep(3)
      }
    }
  }, [providers, prefillDepartment, prefillDoctorId, currentStep, selectedDepartment])

  // Filter providers based on search term
  const filteredProviders = providers.filter(provider => 
    provider.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (provider.location && provider.location.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const handleDepartmentClick = (dept: string) => {
    setSelectedDepartment(dept)
    setSearchTerm("")
    setCurrentStep(2)
  }

  const handleDoctorClick = (doctor: ProviderItem) => {
    setSelectedDoctor(doctor)
    setCurrentStep(3)
  }

  const handleGoBack = () => {
    if (currentStep === 2) {
      setCurrentStep(1)
      setSelectedDepartment(null)
      setProviders([])
      setSearchTerm("")
    } else if (currentStep === 3) {
      setCurrentStep(2)
      setSelectedDoctor(null)
    }
  }

  const handleConfirm = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTimeSlot || !state.user?.id) {
      toast({
        title: "Missing Information",
        description: "Please ensure all appointment details are selected.",
        variant: "destructive"
      })
      return
    }

    setIsBooking(true)
    try {
      // `selectedTimeSlot` is already a 24h string like "HH:MM:SS"
      const startTime = selectedTimeSlot
      
      // Format date as YYYY-MM-DD
      const appointmentDate = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`
      
      // Map consultation type to backend enum
      const consultationTypeMap: Record<string, string> = {
        'VIDEO': 'VIDEO',
        'AUDIO': 'AUDIO', 
        'CHAT': 'CHAT',
        'EMERGENCY': 'EMERGENCY'
      }

      const selectedSlot = availableSlots.find(s => ((s as any).start_time || s.startTime || (s as any).slot_time) === startTime)
      const duration = (selectedSlot as any)?.duration_minutes ?? selectedSlot?.durationMinutes ?? 30

      // Generate video room ID for the appointment
      const videoRoomId = generateVideoRoomId()

      await apiPost('/appointments', {
        patientId: state.user.id,
        providerId: selectedDoctor.id,
        appointmentDate: appointmentDate,
        startTime: startTime,
        durationMinutes: duration,
        consultationType: consultationTypeMap[consultationType] || 'VIDEO',
        urgencyLevel: consultationType === 'EMERGENCY' ? 'HIGH' : 'LOW',
        notes: relatedConsultationId 
          ? `Follow-up appointment for consultation ${relatedConsultationId}` 
          : `Appointment booked through ${selectedDepartment || 'General'} department`,
        videoRoom: videoRoomId,
        relatedConsultationId: relatedConsultationId
      })

      toast({
        title: "Appointment Confirmed!",
        description: `Your appointment has been scheduled for ${selectedDate.toLocaleDateString()} at ${selectedTimeSlot}`,
      })
      
      // Clear URL parameters to prevent state persistence on reload
      router.replace('/patient/appointments', { scroll: false })
      
      // Reset to step 1 after successful booking
      setCurrentStep(1)
      setSelectedDepartment(null)
      setSelectedDoctor(null)
      setProviders([])
      setSearchTerm("")
      setSelectedDate(null)
      setSelectedTimeSlot(null)
      setConsultationType("VIDEO")
      setRelatedConsultationId(null)
    } catch (error: unknown) {
      console.error("Failed to book appointment:", error)
      const description = error instanceof Error ? error.message : "Failed to book appointment. Please try again."
      toast({
        title: "Booking Failed",
        description,
        variant: "destructive"
      })
    } finally {
      setIsBooking(false)
    }
  }

  const renderStep1 = () => (
    <motion.div
      key="step1"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Section Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">Browse by Department</h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Explore our medical departments and find the right specialist for your healthcare needs
        </p>
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {departments.length === 0 ? (
          // Loading skeleton
          Array.from({ length: 8 }).map((_, index) => (
              <Card key={index} className="overflow-hidden backdrop-blur-sm shadow-md hover:shadow-lg transition-all duration-300">
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
              </CardHeader>
              <CardContent className="pt-0">
                <Skeleton className="h-8 w-8 rounded-full mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))
        ) : (
          departments.map((dept, index) => {
            const colorClass = getDepartmentColor(dept, index)
            
            return (
              <Card 
                key={dept} 
                className="overflow-hidden cursor-pointer transition-all duration-300 shadow-md hover:shadow-xl hover:border-blue-200 group bg-white/80 hover:bg-white hover:translate-y-[-2px]"
                onClick={() => handleDepartmentClick(dept)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <div className={cn("p-3 rounded-xl border flex-shrink-0 shadow-md transform transition-all duration-500 group-hover:rotate-6", colorClass)}>
                      {getDepartmentIcon(dept)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-semibold text-gray-900 group-hover:text-blue-700 transition-colors truncate bg-clip-text group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-blue-800">
                          {dept}
                        </CardTitle>
                        <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-blue-500 transition-colors flex-shrink-0 ml-2 transform group-hover:translate-x-1" />
                      </div>
                      <CardDescription className="line-clamp-2 text-sm text-gray-600 mt-1">
                        {dept} Department
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            )
          })
        )}
      </div>
    </motion.div>
  )

  const renderStep2 = () => (
    <motion.div
      key="step2"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleGoBack}
          className="text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Departments
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{selectedDepartment} Department</h2>
          <p className="text-gray-600">
            Meet our {selectedDepartment} specialists
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search doctors by name, specialization, or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Doctors List */}
      <Card className="shadow-lg border-gray-100/80 overflow-hidden rounded-xl bg-white/90 backdrop-blur-sm">
        <CardContent className="p-0">
          <ScrollArea className="max-h-[500px]">
            {loading ? (
              <div className="space-y-4 p-6">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 border rounded-lg">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProviders.length > 0 ? (
              <div className="space-y-4 p-6">
                {filteredProviders.map((provider, index) => (
                    <motion.div
                    key={provider.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    whileHover={{ translateY: -3 }}
                    className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl bg-white hover:border-blue-200 hover:shadow-md shadow-sm transition-all duration-200"
                  >
                    <Avatar className="h-14 w-14 ring-4 ring-blue-50 border border-blue-100/40 shadow-md">
                      <AvatarFallback className="bg-blue-100 text-blue-700 font-medium">
                        {getInitials(provider.name)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {provider.name}
                        </h3>
                        {provider.verified && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                            Verified
                          </Badge>
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">
                        {provider.specialization}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        {provider.email && (
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{provider.email}</span>
                          </div>
                        )}
                        {provider.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            <span>{provider.phone}</span>
                          </div>
                        )}
                        {provider.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate">{provider.location}</span>
                          </div>
                        )}
                        {provider.experienceYears && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{provider.experienceYears} years exp</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2">
                      <Button 
                        size="sm" 
                        className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-md hover:shadow-lg shadow-blue-200/20 hover:shadow-blue-300/30 transition-all duration-300 hover:translate-y-[-2px]"
                        onClick={() => handleDoctorClick(provider)}
                      >
                        <Calendar className="h-3 w-3 mr-1" />
                        See Availability
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="text-center py-12 my-4">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <Stethoscope className="h-16 w-16 text-gray-300 mx-auto mb-6" />
                </motion.div>
                <h3 className="text-xl font-semibold text-gray-700 mb-3">No doctors found</h3>
                <p className="text-gray-500">
                  {searchTerm 
                    ? "No doctors match your search criteria" 
                    : "No doctors available in this department"}
                </p>
              </motion.div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center text-sm text-gray-500">
        <span>
          {loading 
            ? "Loading..." 
            : `${filteredProviders.length} doctor${filteredProviders.length !== 1 ? 's' : ''} found`}
        </span>
      </div>
    </motion.div>
  )

  const renderStep3 = () => (
    <motion.div
      key="step3"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {triageFirstAid && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <div className="font-medium mb-1">Immediate First Aid</div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{triageFirstAid}</pre>
        </div>
      )}
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleGoBack}
          className="text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Doctors
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Confirm Appointment</h2>
          <p className="text-gray-600">Review and confirm your appointment details</p>
        </div>
      </div>

      {/* Doctor Info Card */}
      <Card className="shadow-lg border-gray-100/80 overflow-hidden rounded-xl bg-white/90 backdrop-blur-sm">
        <CardHeader className="bg-gradient-to-r from-green-50/50 to-emerald-50/30">
          <CardTitle className="flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-green-600" />
            Selected Doctor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 ring-4 ring-green-50 border border-green-100/40 shadow-md">
              <AvatarFallback className="bg-blue-100 text-blue-700 font-medium text-lg">
                {getInitials(selectedDoctor?.name || "")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-xl font-semibold text-gray-900">{selectedDoctor?.name}</h3>
              <p className="text-gray-600">{selectedDoctor?.specialization}</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                {selectedDoctor?.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    <span>{selectedDoctor.location}</span>
                  </div>
                )}
                {selectedDoctor?.experienceYears && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{selectedDoctor.experienceYears} years experience</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appointment Scheduling */}
      <Card className="shadow-lg border-gray-100/80 overflow-hidden rounded-xl bg-white/90 backdrop-blur-sm">
        <CardHeader className="bg-gradient-to-r from-blue-50/50 to-indigo-50/30">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            Schedule Your Appointment
          </CardTitle>
          <CardDescription>Select your preferred date and time slot</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Date Selection */}
          <div className="space-y-2">
            <h3 className="text-lg font-medium text-gray-800">Select Date</h3>
            <div className="bg-white/90 p-4 border border-gray-200/80 rounded-xl shadow-md hover:shadow-lg transition-all duration-300">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal h-12 shadow-sm hover:shadow-md transition-all duration-300 border-gray-200 hover:border-blue-200 hover:bg-blue-50/30",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : <span>Choose appointment date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={selectedDate ?? undefined}
                    onSelect={(d: Date | undefined) => setSelectedDate(d ?? null)}
                    disabled={(date: Date) => {
                      // Check min/max date constraints
                      if (isBefore(date, startOfToday())) return true
                      if (isAfter(date, addDays(new Date(), 30))) return true

                      // Check doctor availability
                      if (availableWeekdays && availableWeekdays.length > 0) {
                        const dayOfWeek = date.getDay()
                        // Convert from JavaScript day (0=Sunday) to our system (1=Monday, 7=Sunday)
                        const systemDay = dayOfWeek === 0 ? 7 : dayOfWeek
                        if (!availableWeekdays.includes(systemDay)) return true
                      }

                      // Disable dates that have no actual available slots (fully booked/unavailable)
                      if (selectedDoctor && !providerHasDate(date)) return true

                      return false
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Time Slot Selection */}
          <div className="space-y-2">
            <TimeSlotSelector
              providerId={selectedDoctor?.id || null}
              selectedDate={selectedDate}
              selectedTimeSlot={selectedTimeSlot}
              onTimeSlotSelect={setSelectedTimeSlot}
              slotDuration={30}
            />
              </div>

          {/* Consultation Type Selection */}
          <div className="space-y-2">
            <div className="space-y-1">
              <h3 className="text-xl font-semibold text-gray-800">Consultation Type</h3>
              <p className="text-sm text-gray-500">Choose how you&apos;d like to meet with your doctor</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { 
                  id: "VIDEO", 
                  label: "Video Call", 
                  icon: Video, 
                  description: "Secure video consultation",
                  color: "blue",
                  gradient: "from-blue-500 to-blue-600"
                },
                { 
                  id: "AUDIO", 
                  label: "Audio Call", 
                  icon: Phone, 
                  description: "Voice consultation",
                  color: "green",
                  gradient: "from-green-500 to-green-600"
                },
                { 
                  id: "CHAT", 
                  label: "Chat", 
                  icon: MessageSquare, 
                  description: "Text-based consultation",
                  color: "purple",
                  gradient: "from-purple-500 to-purple-600"
                },
                { 
                  id: "PERSON", 
                  label: "In person", 
                  icon: MapPin, 
                  description: "Visit at clinic",
                  color: "violet",
                  gradient: "from-violet-500 to-violet-600"
                },
                { 
                  id: "EMERGENCY", 
                  label: "Emergency", 
                  icon: AlertTriangle, 
                  description: "Urgent medical assistance",
                  color: "red",
                  gradient: "from-red-500 to-red-600"
                }
              ].map((type, index) => (
                <motion.div
                  key={type.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant="outline"
                    className={cn(
                      "h-auto p-3 flex flex-col items-center gap-2 transition-all duration-300 group relative overflow-hidden w-full min-h-[120px] rounded-xl",
                      consultationType === type.id
                        ? `bg-gradient-to-br ${type.gradient} hover:opacity-90 text-white shadow-xl shadow-${type.color}-500/30 border-${type.color}-500 scale-105`
                        : "border-gray-200 hover:border-gray-300 hover:bg-gradient-to-br hover:from-gray-50 hover:to-gray-100 hover:text-gray-700 hover:shadow-lg hover:shadow-gray-500/10 hover:scale-102"
                    )}
                    onClick={() => setConsultationType(type.id)}
                  >
                    {/* Background gradient overlay for selected state */}
                    {consultationType === type.id && (
                      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
                    )}
                    
                    <div className="relative z-10 flex flex-col items-center gap-2">
                      <div className={cn(
                        "p-3 rounded-full transition-all duration-300",
                        consultationType === type.id
                          ? "bg-white/20 text-white"
                          : `bg-${type.color}-50 text-${type.color}-600 group-hover:bg-${type.color}-100`
                      )}>
                        <type.icon className="w-5 h-5" />
                      </div>
                      
                      <div className="text-center">
                        <div className="font-semibold text-sm mb-1">{type.label}</div>
                        <div className="text-xs opacity-80 leading-relaxed">{type.description}</div>
                      </div>
                    </div>
                    
                    {/* Selection indicator */}
                    {consultationType === type.id && (
                      <div className="absolute top-3 right-3 w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">
                        <CheckCircle className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Appointment Summary */}
          {selectedDate && selectedTimeSlot && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 shadow-sm"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="p-2 bg-blue-100 rounded-full">
                  <CheckCircle className="h-4 w-4 text-blue-600" />
                </div>
                <h4 className="font-semibold text-blue-900">Appointment Summary</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-blue-800">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span><strong>Date:</strong> {selectedDate.toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span><strong>Time:</strong> {selectedTimeSlot}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-blue-200 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  </div>
                  <span><strong>Duration:</strong> {(availableSlots.find(s => (s.startTime || (s as any).slot_time) === selectedTimeSlot)?.durationMinutes) || 30} minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-blue-200 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  </div>
                  <span><strong>Type:</strong> {consultationType === 'VIDEO' ? 'Video Call' : 
                                               consultationType === 'AUDIO' ? 'Audio Call' : 
                                               consultationType === 'CHAT' ? 'Chat' : 
                                               consultationType === 'PERSON' ? 'In person' : 
                                               consultationType === 'EMERGENCY' ? 'Emergency' : 'Video Call'}</span>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        <Button 
          variant="outline" 
          onClick={handleGoBack}
          className="border-gray-200 hover:bg-gray-50 hover:border-gray-300 shadow-sm hover:shadow transition-all duration-300 rounded-lg"
        >
          Back
        </Button>
        <Button 
          onClick={handleConfirm} 
          disabled={!selectedDate || !selectedTimeSlot || isBooking}
          className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 shadow-lg shadow-green-200/30 hover:shadow-xl hover:shadow-green-300/40 disabled:opacity-70 disabled:shadow-none disabled:bg-gray-400 disabled:bg-none disabled:cursor-not-allowed transition-all duration-300 hover:translate-y-[-2px]"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          {isBooking ? "Booking..." : "Confirm Appointment"}
        </Button>
      </div>
    </motion.div>
  )

  return (
    <div className="max-w-6xl mx-auto">
      <AnimatePresence mode="wait">
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
      </AnimatePresence>
    </div>
  )
}
