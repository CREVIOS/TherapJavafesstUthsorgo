"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, ChevronLeft, ChevronRight, Clock, CheckCircle, User, Video, Phone, MapPin, MessageSquare, AlertTriangle } from "lucide-react"
import { confirmAppointment, cancelAppointment } from "@/lib/api"
import { cn } from "@/lib/utils"
import { getProviderAppointments, type AppointmentWithPatient } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

export function AppointmentCalendar() {
  // Initialize with the current date 
  const currentSystemDate = new Date();
  const initialDate = new Date(
    currentSystemDate.getFullYear(), 
    currentSystemDate.getMonth(),
    currentSystemDate.getDate()
  );
  
  const [currentDate, setCurrentDate] = useState(initialDate);
  const [appointments, setAppointments] = useState<AppointmentWithPatient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { state } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [refreshing, setRefreshing] = useState(false)

  // Fetch appointments on component mount
  useEffect(() => {
    const fetchAppointments = async () => {
      if (!state.user?.id) {
        console.log('No user ID available, skipping appointment fetch')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        console.log('Fetching appointments for provider:', state.user.id)
        const data = await getProviderAppointments(state.user.id)
        console.log('Fetched appointments:', data)
        
        if (data.length > 0) {
          // Log the format of the first appointment to debug date issues
          console.log('Sample appointment structure:', {
            full: data[0],
            date: data[0].appointment_date,
            dateType: typeof data[0].appointment_date,
            parsedDate: new Date(data[0].appointment_date),
            currentDate: currentDate,
            currentDateISO: currentDate.toISOString()
          })
        } else {
          console.log('No appointments returned from API')
        }
        
        // Sort appointments by date and time (backend already does this but ensure it's correct)
        const sortedData = data.sort((a, b) => {
          const dateA = new Date(a.appointment_date)
          const dateB = new Date(b.appointment_date)
          if (dateA.getTime() !== dateB.getTime()) {
            return dateA.getTime() - dateB.getTime()
          }
          // If same date, sort by time - start_time is already a string in "HH:MM:SS" format
          const timeA = a.start_time || '00:00:00'
          const timeB = b.start_time || '00:00:00'
          return timeA.localeCompare(timeB)
        })
        
        console.log('Sorted appointments:', sortedData)
        console.log('Total appointment count:', sortedData.length)
        setAppointments(sortedData)
      } catch (err) {
        console.error('Failed to fetch appointments:', err)
        setError('Failed to load appointments')
      } finally {
        setLoading(false)
      }
    }

    if (state.user?.id) {
      fetchAppointments()
    }
  }, [state.user?.id])

  const refetch = async () => {
    if (!state.user?.id) return
    try {
      setRefreshing(true)
      const data = await getProviderAppointments(state.user.id)
      const sortedData = data.sort((a, b) => {
        const dateA = new Date(a.appointment_date)
        const dateB = new Date(b.appointment_date)
        if (dateA.getTime() !== dateB.getTime()) return dateA.getTime() - dateB.getTime()
        const timeA = a.start_time || '00:00:00'
        const timeB = b.start_time || '00:00:00'
        return timeA.localeCompare(timeB)
      })
      setAppointments(sortedData)
    } finally {
      setRefreshing(false)
    }
  }

  // Helper functions for data mapping
  
  // Function to get current system year
  const getCurrentSystemYear = () => {
    return new Date().getFullYear();
  }
  const formatTime = (timeString: string) => {
    if (!timeString || typeof timeString !== 'string') {
      console.warn('formatTime received invalid timeString:', timeString)
      return 'N/A'
    }
    
    // timeString is in "HH:MM:SS" format, directly from the database
    // No timezone conversion should be applied - we only format for display
    const [hours, minutes] = timeString.split(':')
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minutes} ${ampm}`
  }

  const getAppointmentType = (notes: string) => {
    if (notes.toLowerCase().includes('follow-up') || notes.toLowerCase().includes('followup')) {
      return 'Follow-up'
    } else if (notes.toLowerCase().includes('initial') || notes.toLowerCase().includes('first')) {
      return 'Initial Consultation'
    } else if (notes.toLowerCase().includes('annual') || notes.toLowerCase().includes('physical')) {
      return 'Comprehensive Exam'
    }
    return 'Consultation'
  }

  const mapStatus = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'confirmed'
      case 'SCHEDULED':
        return 'pending'
      case 'CANCELLED':
        return 'cancelled'
      case 'COMPLETED':
        return 'completed'
      case 'IN_PROGRESS':
        return 'in-progress'
      case 'NO_SHOW':
        return 'no-show'
      default:
        return 'pending'
    }
  }

  const mapConsultationType = (type: string) => {
    switch (type) {
      case 'VIDEO':
        return 'video'
      case 'AUDIO':
        return 'phone'
      case 'CHAT':
        return 'chat'
      case 'PERSON':
        return 'in-person'
      case 'EMERGENCY':
        return 'emergency'
      default:
        return 'video'
    }
  }

  // Group appointments by date
  const groupedAppointments = appointments.reduce((groups, appointment) => {
    if (!appointment.appointment_date) {
      console.warn('Appointment missing appointment_date:', appointment)
      return groups
    }
    
    const date = appointment.appointment_date
    if (!groups[date]) {
      groups[date] = []
    }
    
    console.log('Processing appointment:', appointment)
    groups[date].push({
      id: appointment.id || 'unknown-id',
      patientName: appointment.patient_name || 'Unknown Patient',
      time: formatTime(appointment.start_time),
      duration: `${appointment.duration_minutes || 30} min`,
      type: getAppointmentType(appointment.notes || ''),
      status: mapStatus(appointment.status || 'SCHEDULED'),
      consultationType: mapConsultationType(appointment.consultation_type || 'VIDEO'),
      chiefComplaint: appointment.notes || 'No notes available',
      appointmentDate: appointment.appointment_date,
    })
    return groups
  }, {} as Record<string, any[]>)

  // Parse and format the current date to match the format returned by the API (YYYY-MM-DD)
  const formatDateToYYYYMMDD = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Format the current date in YYYY-MM-DD format for comparison
  const currentDateFormatted = formatDateToYYYYMMDD(currentDate);
  
  console.log('Current date formatted for comparison:', currentDateFormatted);
  
  // Filter appointments for the current date
  const todayAppointments = appointments.filter(appointment => {
    if (!appointment.appointment_date) return false;
    
    // No need to parse the appointment_date as it's already in YYYY-MM-DD format
    const appointmentDate = appointment.appointment_date;
    
    // Debug logging
    console.log(`Appointment date: ${appointmentDate}, Current date: ${currentDateFormatted}, Match: ${appointmentDate === currentDateFormatted}`);
    
    return appointmentDate === currentDateFormatted;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200"
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200"
      case "cancelled":
        return "bg-red-50 text-red-700 border-red-200"
      case "completed":
        return "bg-blue-50 text-blue-700 border-blue-200"
      case "in-progress":
        return "bg-purple-50 text-purple-700 border-purple-200"
      case "no-show":
        return "bg-gray-50 text-gray-700 border-gray-200"
      default:
        return "bg-slate-50 text-slate-700 border-slate-200"
    }
  }

  const getConsultationIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="w-4 h-4 text-blue-600" />
      case "phone":
        return <Phone className="w-4 h-4 text-emerald-600" />
      case "chat":
        return <MessageSquare className="w-4 h-4 text-purple-600" />
      case "emergency":
        return <AlertTriangle className="w-4 h-4 text-red-600" />
      case "in-person":
        return <MapPin className="w-4 h-4 text-violet-600" />
      default:
        return <User className="w-4 h-4" />
    }
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const navigateDate = (direction: "prev" | "next") => {
    const newDate = new Date(currentDate)
    newDate.setDate(currentDate.getDate() + (direction === "next" ? 1 : -1))
    setCurrentDate(newDate)
    
    // Debug info when navigating
    console.log('Navigated to date:', {
      date: newDate,
      formatted: formatDateToYYYYMMDD(newDate)
    })
  }

  return (
    <div className="space-y-8">
      {/* Calendar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 bg-gradient-to-r from-slate-50 to-white rounded-xl border border-slate-200/80 shadow-md">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">{formatDate(currentDate)}</h2>
          <p className="text-slate-600 flex items-center gap-2">
            <span className="inline-flex items-center justify-center p-1 rounded-full bg-blue-100">
              <Calendar className="h-3.5 w-3.5 text-blue-700" />
            </span>
            <span>{todayAppointments.length} appointments scheduled</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shadow-sm rounded-lg border border-slate-100 bg-white p-1">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigateDate("prev")} 
            className={cn(
              "h-9 w-9 p-0 border-slate-200 rounded-md",
              "hover:bg-slate-50 hover:text-blue-700 transition-all duration-300",
              "shadow-sm"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              // Set to today using the current system year
              const today = new Date();
              setCurrentDate(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
            }}
            className="px-4 border-slate-200 hover:bg-slate-50 hover:text-blue-700 transition-all duration-300 font-medium rounded-md shadow-sm"
          >
            Today
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigateDate("next")} 
            className={cn(
              "h-9 w-9 p-0 border-slate-200 rounded-md",
              "hover:bg-slate-50 hover:text-blue-700 transition-all duration-300",
              "shadow-sm"
            )}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Current Day Appointments */}
      <div className="grid gap-5">
        {loading ? (
          <Card className="border-slate-200 shadow-md overflow-hidden">
            <div className="absolute h-1 w-full top-0 left-0 bg-blue-500/20" />
            <CardContent className="p-10 text-center">
              <div className="text-blue-400 mb-5 bg-blue-50 h-20 w-20 rounded-full flex items-center justify-center mx-auto shadow-sm animate-spin">
                <Clock className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-medium text-slate-900 mb-2">Loading appointments...</h3>
              <p className="text-slate-600 max-w-sm mx-auto">Please wait while we fetch your schedule.</p>
            </CardContent>
          </Card>
        ) : error ? (
          <Card className="border-red-200 shadow-md overflow-hidden">
            <div className="absolute h-1 w-full top-0 left-0 bg-red-500/20" />
            <CardContent className="p-10 text-center">
              <div className="text-red-400 mb-5 bg-red-50 h-20 w-20 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Clock className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-medium text-red-900 mb-2">Error loading appointments</h3>
              <p className="text-red-600 max-w-sm mx-auto">{error}</p>
            </CardContent>
          </Card>
        ) : todayAppointments.length === 0 ? (
          <Card className="border-slate-200 shadow-md overflow-hidden">
            <div className="absolute h-1 w-full top-0 left-0 bg-blue-500/20" />
            <CardContent className="p-10 text-center">
              <div className="text-blue-400 mb-5 bg-blue-50 h-20 w-20 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Clock className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-medium text-slate-900 mb-2">No appointments scheduled for this day</h3>
              <div className="text-slate-600 max-w-sm mx-auto">
                <p>There are no appointments scheduled for {formatDate(currentDate)}.</p>
                {appointments.length > 0 && (
                  <p className="block mt-2 text-blue-600">
                    Try another date - you have {appointments.length} appointment(s) in total.
                  </p>
                )}
                {appointments.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div className="text-sm font-medium">Quick navigate to appointment dates:</div>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(new Set(appointments.map(apt => apt.appointment_date))).map(date => (
                        <button
                          key={date}
                          onClick={() => {
                            const [year, month, day] = date.split('-').map(Number);
                            setCurrentDate(new Date(year, month-1, day));
                          }}
                          className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded hover:bg-blue-100"
                        >
                          {date}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Show only appointments for the selected date, sorted by time */}
            {todayAppointments
              .map(appointment => ({
                id: appointment.id || 'unknown-id',
                patientId: (appointment as any).patient_id,
                patientName: appointment.patient_name || 'Unknown Patient',
                time: formatTime(appointment.start_time),
                duration: `${appointment.duration_minutes || 30} min`,
                type: getAppointmentType(appointment.notes || ''),
                status: mapStatus(appointment.status || 'SCHEDULED'),
                consultationType: mapConsultationType(appointment.consultation_type || 'VIDEO'),
                chiefComplaint: appointment.notes || 'No notes available',
                appointmentDate: appointment.appointment_date,
                startTime: appointment.start_time || '00:00:00',
                videoRoom: (appointment as any).video_room || (appointment as any).videoRoom
              }))
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
              .map((appointment) => (
                <Card 
                  key={appointment.id} 
                  className={cn(
                    "border border-slate-200 hover:border-slate-300",
                    "shadow-md hover:shadow-lg",
                    "transition-all duration-300 group overflow-hidden"
                  )}
                >
                  <div className={cn(
                    "absolute h-1.5 w-full top-0 left-0 opacity-80",
                    appointment.status === "confirmed" ? "bg-gradient-to-r from-blue-500 to-blue-600" :
                    appointment.status === "pending" ? "bg-gradient-to-r from-amber-500 to-amber-600" :
                    "bg-gradient-to-r from-red-500 to-red-600"
                  )}/>
                  <CardContent className="p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                      <div className="flex items-start sm:items-center gap-5">
                        <div className="text-center min-w-[90px] p-3 bg-slate-50 rounded-lg shadow-sm">
                          <div className="text-lg font-bold text-blue-700 group-hover:text-blue-800 transition-colors duration-300">{appointment.time}</div>
                          <div className="text-xs text-slate-500 mt-1">{appointment.duration}</div>
                        </div>

                        <div className="hidden sm:block w-px h-16 bg-slate-200"></div>

                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2.5 mb-2">
                            <h4 className="font-semibold text-slate-900 group-hover:text-blue-700 transition-colors duration-300">{appointment.patientName}</h4>
                            <Badge variant="outline" className="text-xs border-slate-200 shadow-sm">
                              {appointment.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600 mb-3">{appointment.chiefComplaint}</p>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1 rounded-full shadow-sm">
                              {getConsultationIcon(appointment.consultationType)}
                              <span className="text-xs text-slate-700 capitalize font-medium">{appointment.consultationType}</span>
                            </div>
                            <Badge className={`${getStatusColor(appointment.status)} shadow-sm`} variant="secondary">
                              {appointment.status}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-4 sm:mt-0">
                        {appointment.status === "confirmed" && (
                          <Button 
                            size="sm" 
                            className={cn(
                              "bg-gradient-to-r from-blue-600 to-indigo-600",
                              "hover:from-blue-700 hover:to-indigo-700",
                              "text-white shadow-md hover:shadow-lg",
                              "transition-all duration-300 px-5 py-2.5"
                            )}
                            onClick={() => {
                              // Always route through unified doctor consultation page
                              const qp = `appointmentId=${appointment.id}&patientId=${appointment.patientId || ''}${appointment.videoRoom ? `&channel=${appointment.videoRoom}` : ''}`
                              router.push(`/doctor/consultation?${qp}`)
                            }}
                          >
                            Start Session
                          </Button>
                        )}
                        {appointment.status === "pending" && (
                          <>
                            <Button 
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white"
                              disabled={refreshing}
                              onClick={async () => {
                                try {
                                  await confirmAppointment(appointment.id)
                                  toast({ title: 'Appointment confirmed', description: 'The patient has been confirmed.' })
                                  await refetch()
                                } catch (e: any) {
                                  toast({ title: 'Confirm failed', description: e?.message || 'Please try again.', variant: 'destructive' })
                                }
                              }}
                            >
                              Confirm
                            </Button>
                            <Button 
                              size="sm"
                              variant="outline"
                              className="border-red-200 text-red-700 hover:bg-red-50"
                              disabled={refreshing}
                              onClick={async () => {
                                try {
                                  await cancelAppointment(appointment.id)
                                  toast({ title: 'Appointment cancelled', description: 'The appointment has been cancelled.' })
                                  await refetch()
                                } catch (e: any) {
                                  toast({ title: 'Cancel failed', description: e?.message || 'Please try again.', variant: 'destructive' })
                                }
                              }}
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                        {/* Removed duplicate Confirm button */}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>

      {/* Quick Stats
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-8">
        <Card className="border border-emerald-100 shadow-md hover:shadow-lg transition-all duration-300 group overflow-hidden">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-emerald-500 to-emerald-600 opacity-80"></div>
          <CardContent className="p-5 text-center">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-emerald-50 text-emerald-600 mb-3 group-hover:bg-emerald-100 transition-colors duration-300 shadow-sm">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div className="text-2xl font-bold text-emerald-700 group-hover:scale-110 transition-transform duration-300">
              {appointments.filter((apt) => mapStatus(apt.status) === "confirmed").length}
            </div>
            <div className="text-sm text-slate-600 mt-1">Confirmed</div>
          </CardContent>
        </Card>
        <Card className="border border-amber-100 shadow-md hover:shadow-lg transition-all duration-300 group overflow-hidden">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-amber-500 to-amber-600 opacity-80"></div>
          <CardContent className="p-5 text-center">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-amber-50 text-amber-600 mb-3 group-hover:bg-amber-100 transition-colors duration-300 shadow-sm">
              <Clock className="w-6 h-6" />
            </div>
            <div className="text-2xl font-bold text-amber-700 group-hover:scale-110 transition-transform duration-300">
              {appointments.filter((apt) => mapStatus(apt.status) === "pending").length}
            </div>
            <div className="text-sm text-slate-600 mt-1">Pending</div>
          </CardContent>
        </Card>
        <Card className="border border-blue-100 shadow-md hover:shadow-lg transition-all duration-300 group overflow-hidden">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-80"></div>
          <CardContent className="p-5 text-center">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-blue-50 text-blue-600 mb-3 group-hover:bg-blue-100 transition-colors duration-300 shadow-sm">
              <Video className="w-6 h-6" />
            </div>
            <div className="text-2xl font-bold text-blue-700 group-hover:scale-110 transition-transform duration-300">
              {appointments.filter((apt) => mapConsultationType(apt.consultation_type) === "video").length}
            </div>
            <div className="text-sm text-slate-600 mt-1">Video Calls</div>
          </CardContent>
        </Card>
        <Card className="border border-violet-100 shadow-md hover:shadow-lg transition-all duration-300 group overflow-hidden">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-violet-500 to-violet-600 opacity-80"></div>
          <CardContent className="p-5 text-center">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-violet-50 text-violet-600 mb-3 group-hover:bg-violet-100 transition-colors duration-300 shadow-sm">
              <Phone className="w-6 h-6" />
            </div>
            <div className="text-2xl font-bold text-violet-700 group-hover:scale-110 transition-transform duration-300">
              {appointments.filter((apt) => mapConsultationType(apt.consultation_type) === "phone").length}
            </div>
            <div className="text-sm text-slate-600 mt-1">Audio Calls</div>
          </CardContent>
        </Card>
      </div> */}
    </div>
  )
}