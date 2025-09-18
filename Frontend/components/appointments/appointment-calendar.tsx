"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, ChevronLeft, ChevronRight, Clock, CheckCircle, User, Video, Phone, MapPin, MessageSquare, AlertTriangle, MoreHorizontal } from "lucide-react"
import { confirmAppointment, cancelAppointment } from "@/lib/api"
import { getConsultationRecordByAppointment, createConsultationRecord } from "@/lib/api"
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

  // Generate week dates for horizontal calendar
  const getWeekDates = () => {
    const dates = []
    const startDate = new Date(currentDate)
    startDate.setDate(currentDate.getDate() - 3) // 3 days before current
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate)
      date.setDate(startDate.getDate() + i)
      dates.push(date)
    }
    return dates
  }

  const weekDates = getWeekDates()

  return (
    <div className="space-y-6">
      {/* Header */}
      {/* <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg">
            <Calendar className="h-5 w-5 text-blue-600" />
          </div>
          <h2 className="text-xl font-medium text-gray-900">Schedule</h2>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </div> */}

      {/* Horizontal Date Picker */}
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigateDate("prev")}
          className="h-8 w-8 rounded-full"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        
        <div className="flex gap-2">
          {weekDates.map((date, index) => {
            const isSelected = formatDateToYYYYMMDD(date) === currentDateFormatted
            const dayNum = date.getDate()
            
            return (
              <button
                key={index}
                onClick={() => setCurrentDate(new Date(date))}
                className={cn(
                  "flex flex-col items-center justify-center w-12 h-16 rounded-2xl transition-all duration-200",
                  isSelected 
                    ? "bg-blue-600 text-white" 
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                )}
              >
                <span className={cn(
                  "text-sm font-medium",
                  isSelected ? "text-white" : "text-gray-900"
                )}>
                  {dayNum}
                </span>
              </button>
            )
          })}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigateDate("next")}
          className="h-8 w-8 rounded-full"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>


      {/* Appointments List */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3 text-gray-500">
              <Clock className="h-5 w-5 animate-spin" />
              <span>Loading appointments...</span>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="text-red-500 mb-2">Error loading appointments</div>
              <div className="text-sm text-gray-500">{error}</div>
            </div>
          </div>
        ) : todayAppointments.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="text-gray-500 mb-2">No appointments scheduled</div>
              <div className="text-sm text-gray-400">
                No appointments for {formatDate(currentDate)}
              </div>
              {appointments.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="text-sm text-gray-600">Available dates:</div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {Array.from(new Set(appointments.map(apt => apt.appointment_date))).map(date => (
                      <button
                        key={date}
                        onClick={() => {
                          const [year, month, day] = date.split('-').map(Number);
                          setCurrentDate(new Date(year, month-1, day));
                        }}
                        className="px-3 py-1 text-xs bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100"
                      >
                        {date}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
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
                  className="border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {/* Doctor Avatar Placeholder */}
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                          <User className="w-6 h-6 text-gray-400" />
                        </div>
                        
                        {/* Appointment Details */}
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 mb-1">
                            {appointment.patientName}
                          </h3>
                          <p className="text-sm text-gray-500 mb-2">
                            {appointment.type}
                          </p>
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              <Clock className="w-3 h-3" />
                              {appointment.time}
                            </div>
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              {getConsultationIcon(appointment.consultationType)}
                              <span className="capitalize">{appointment.consultationType}</span>
                            </div>
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-xs border",
                                getStatusColor(appointment.status)
                              )}
                            >
                              {appointment.status}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons - Right Side */}
                      <div className="flex items-center gap-2">
                        {appointment.status === "confirmed" && (
                          <Button 
                            size="sm" 
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={async () => {
                              // Ensure a consultation record exists and is linked before navigation
                              try {
                                const apptId = String(appointment.id)
                                if (apptId && apptId !== 'unknown-id') {
                                  try {
                                    const existing = await getConsultationRecordByAppointment(apptId)
                                    if (!existing || !(existing as any).id) {
                                      await createConsultationRecord({ appointmentId: apptId })
                                    }
                                  } catch {}
                                }
                              } finally {
                                // Always route through unified doctor consultation page
                                const qp = `appointmentId=${appointment.id}&patientId=${appointment.patientId || ''}${appointment.videoRoom ? `&channel=${appointment.videoRoom}` : ''}`
                                router.push(`/doctor/consultation?${qp}`)
                              }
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
                        {/* <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button> */}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}