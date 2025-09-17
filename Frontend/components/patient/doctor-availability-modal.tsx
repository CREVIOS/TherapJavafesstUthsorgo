"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { CalendarCheck, Clock, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { getProviderSchedulesPublic, type WeeklySchedule } from "@/lib/api"

interface DoctorAvailabilityModalProps {
  isOpen: boolean
  onClose: () => void
  doctorId: string
  doctorName: string
  doctorSpecialization: string
}

// Days of the week for display
const DAYS_OF_WEEK = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
]

export function DoctorAvailabilityModal({ 
  isOpen, 
  onClose, 
  doctorId, 
  doctorName, 
  doctorSpecialization 
}: DoctorAvailabilityModalProps) {
  const [schedules, setSchedules] = useState<WeeklySchedule[]>([])
  const [loading, setLoading] = useState(false)

  const fetchDoctorSchedule = useCallback(async () => {
    setLoading(true)
    try {
      const doctorSchedules = await getProviderSchedulesPublic(doctorId)
      setSchedules(doctorSchedules)
    } catch (error) {
      console.error('Error fetching doctor schedule:', error)
      setSchedules([])
    } finally {
      setLoading(false)
    }
  }, [doctorId])

  // Fetch doctor's schedule when modal opens
  useEffect(() => {
    if (isOpen && doctorId) {
      fetchDoctorSchedule()
    }
  }, [fetchDoctorSchedule, isOpen, doctorId])

  // Group schedules by day of week for better display
  const groupedSchedules = schedules.reduce((acc, schedule) => {
    const day = schedule.dayOfWeek
    if (!acc[day]) {
      acc[day] = []
    }
    acc[day].push(schedule)
    return acc
  }, {} as Record<number, WeeklySchedule[]>)

  // Sort schedules within each day by start time
  Object.keys(groupedSchedules).forEach(day => {
    groupedSchedules[parseInt(day)].sort((a, b) => 
      a.startTime.localeCompare(b.startTime)
    )
  })

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <div className="p-2 rounded-md bg-blue-100 text-blue-600">
              <CalendarCheck className="w-5 h-5" />
            </div>
            Dr. {doctorName}&apos;s Availability
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            {doctorSpecialization} • Weekly Schedule
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              <span className="ml-2 text-slate-500">Loading availability...</span>
            </div>
          ) : schedules.length === 0 ? (
            <div className="text-center py-8">
              <CalendarCheck className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">No Schedule Available</h3>
              <p className="text-gray-500">
                This doctor hasn&apos;t set up their weekly availability yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-medium text-lg text-slate-800">Weekly Schedule</h3>
              
              <div className="grid gap-3">
                {DAYS_OF_WEEK.map((day) => {
                  const daySchedules = groupedSchedules[day.value] || []
                  
                  return (
                    <Card key={day.value} className="overflow-hidden border border-slate-200 bg-white">
                      <CardContent className="p-0">
                        <div className="flex items-center justify-between p-4">
                          <div className="flex items-center space-x-4">
                            <div className={cn(
                              "p-2 rounded-full",
                              daySchedules.length > 0 
                                ? "bg-green-50 text-green-600" 
                                : "bg-gray-50 text-gray-400"
                            )}>
                              <CalendarCheck className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <p className={cn(
                                "font-medium",
                                daySchedules.length > 0 ? "text-slate-800" : "text-gray-400"
                              )}>
                                {day.label}
                              </p>
                              {daySchedules.length > 0 ? (
                                <div className="space-y-1">
                                  {daySchedules.map((schedule) => (
                                    <div key={schedule.id} className="flex items-center gap-2 text-sm text-slate-600">
                                      <Clock className="h-3 w-3" />
                                      <span>
                                        {schedule.startTime ? schedule.startTime.substring(0, 5) : 'N/A'} - {schedule.endTime ? schedule.endTime.substring(0, 5) : 'N/A'}
                                      </span>
                                      <span className="text-slate-400">•</span>
                                      <span className="text-slate-500">
                                        {schedule.slotDurationMinutes} min slots
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-400 italic">Not available</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}
        </div>
        
        <div className="flex justify-end mt-6 pt-4 border-t border-slate-100">
          <Button 
            onClick={onClose}
            className="bg-blue-500 hover:bg-blue-600 text-white"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
