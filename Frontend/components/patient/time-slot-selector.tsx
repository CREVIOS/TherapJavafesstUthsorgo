"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Clock, RefreshCw, AlertCircle, CheckCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAvailableTimeSlots, AvailableSlot } from "@/hooks/use-available-time-slots"

interface TimeSlotSelectorProps {
  providerId: string | null
  selectedDate: Date | null
  selectedTimeSlot: string | null
  onTimeSlotSelect: (timeSlot: string) => void
  slotDuration?: number // fallback in minutes if API lacks duration
}

export function TimeSlotSelector({
  providerId,
  selectedDate,
  selectedTimeSlot,
  onTimeSlotSelect,
  slotDuration = 30
}: TimeSlotSelectorProps) {
  const { timeSlots, loading, error, refetch } = useAvailableTimeSlots({
    providerId,
    selectedDate
  })

  const formatTimeSlot = (timeSlot: string) => {
    // Convert "HH:MM:SS" or "HH:MM" to "HH:MM AM/PM"
    const [hours, minutes] = timeSlot.split(':')
    const hour = parseInt(hours, 10)
    const minute = minutes || '00'
    
    if (hour === 0) {
      return `12:${minute} AM`
    } else if (hour < 12) {
      return `${hour}:${minute} AM`
    } else if (hour === 12) {
      return `12:${minute} PM`
    } else {
      return `${hour - 12}:${minute} PM`
    }
  }

  const getSlotEndTime = (timeSlot: string, duration: number) => {
    const [hours, minutes] = timeSlot.split(':')
    const hour = parseInt(hours, 10)
    const minute = parseInt(minutes || '00', 10)
    
    const totalMinutes = hour * 60 + minute + duration
    const endHour = Math.floor(totalMinutes / 60)
    const endMinute = totalMinutes % 60
    
    if (endHour === 0) {
      return `12:${endMinute.toString().padStart(2, '0')} AM`
    } else if (endHour < 12) {
      return `${endHour}:${endMinute.toString().padStart(2, '0')} AM`
    } else if (endHour === 12) {
      return `12:${endMinute.toString().padStart(2, '0')} PM`
    } else {
      return `${endHour - 12}:${endMinute.toString().padStart(2, '0')} PM`
    }
  }

  if (!selectedDate) {
    return (
      <div className="text-center py-8">
        <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-700 mb-2">Select a Date First</h3>
        <p className="text-gray-500">
          Please choose an appointment date to view available time slots
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-xl font-semibold text-gray-800">Available Time Slots</h3>
            <p className="text-sm text-gray-500">Loading available time slots...</p>
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-xl font-semibold text-gray-800">Available Time Slots</h3>
            <p className="text-sm text-gray-500">Unable to load time slots</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="h-9 px-4 border-red-200 hover:border-red-300 hover:bg-red-50 text-red-600 hover:text-red-700"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </div>
        <Alert className="border-red-200 bg-red-50 rounded-xl">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700">
            {error}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (timeSlots.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-xl font-semibold text-gray-800">Available Time Slots</h3>
            <p className="text-sm text-gray-500">No slots available for this date</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="h-9 px-4 border-gray-200 hover:border-blue-300 hover:bg-blue-50"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
        <div className="text-center py-12 border border-dashed border-gray-200 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100/50">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No Available Slots</h3>
          <p className="text-gray-500 max-w-md mx-auto">
            No time slots are available for the selected date. Please try another date or contact the clinic directly.
          </p>
        </div>
      </div>
    )
  }

  // Filter out any malformed/dummy slots without a valid start time
  const cleanedSlots = timeSlots.filter((s) => {
    const start = (s as any).start_time || (s as any).startTime || (s as any).slot_time
    if (!start || typeof start !== 'string') return false
    // Drop obvious dummy midnight placeholders
    if (start === '00:00' || start === '00:00:00') return false
    return /^\d{2}:\d{2}(:\d{2})?$/.test(start)
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-xl font-semibold text-gray-800">Available Time Slots</h3>
          <p className="text-sm text-gray-500">Choose your preferred appointment time</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 px-3 py-1.5 text-sm font-medium">
            <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2 animate-pulse"></div>
            {cleanedSlots.length} slot{cleanedSlots.length !== 1 ? 's' : ''} available
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="h-9 px-4 border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        {cleanedSlots.map((slot, index) => {
          const start = (slot as any).start_time || slot.startTime || (slot as any).slot_time || "00:00:00"
          const end = (slot as any).end_time || (slot as any).endTime
          const duration = (slot as any).duration_minutes || slot.durationMinutes || slotDuration || 30
          const isSelected = selectedTimeSlot === start
          const formattedTime = formatTimeSlot(start)
          const endTime = end ? formatTimeSlot(end) : getSlotEndTime(start, duration)

          return (
            <motion.div
              key={`${start}-${index}`}
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ 
                duration: 0.3, 
                delay: index * 0.05,
                ease: "easeOut"
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button
                variant="outline"
                className={cn(
                  "h-auto p-4 w-32 flex flex-col items-center justify-center gap-2 transition-all duration-300 group relative overflow-hidden",
                  isSelected
                    ? "bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg shadow-blue-500/25 border-blue-500"
                    : "border-gray-200 hover:border-blue-300 hover:bg-gradient-to-br hover:from-blue-50 hover:to-blue-100 hover:text-blue-700 hover:shadow-md hover:shadow-blue-500/10"
                )}
                onClick={() => onTimeSlotSelect(start)}
              >
                {/* Background gradient overlay for selected state */}
                {isSelected && (
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
                )}
                
                <div className="flex items-center gap-2 relative z-10">
                  {isSelected ? (
                    <CheckCircle className="h-5 w-5 text-white" />
                  ) : (
                    <Clock className="h-5 w-5 text-gray-500 group-hover:text-blue-600 transition-colors duration-200" />
                  )}
                </div>
                
                <div className="text-center relative z-10">
                  <div className="font-semibold text-sm">{formattedTime}</div>
                  <div className="text-xs opacity-80 mt-0.5">
                    - {endTime}
                  </div>
                </div>
                
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs px-3 py-1 font-medium transition-all duration-200",
                    isSelected
                      ? "bg-white/20 text-white border-white/30 backdrop-blur-sm"
                      : "bg-gray-100 text-gray-600 border-gray-200 group-hover:bg-blue-100 group-hover:text-blue-600 group-hover:border-blue-200"
                  )}
                >
                  {duration} min
                </Badge>
              </Button>
            </motion.div>
          )
        })}
      </div>

      {/* {selectedTimeSlot && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1 bg-blue-100 rounded-full">
              <CheckCircle className="h-5 w-5 text-blue-600" />
            </div>
            <h4 className="font-semibold text-blue-900">Selected Time Slot</h4>
          </div>
          <div className="space-y-2 space-x-4 text-sm text-blue-800">
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4" />
              <span><strong>Time:</strong> {formatTimeSlot(selectedTimeSlot)} - {getSlotEndTime(selectedTimeSlot)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-200 rounded-full flex items-center justify-center">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              </div>
              <span><strong>Duration:</strong> {slotDuration} minutes</span>
            </div>
          </div>
        </motion.div>
      )} */}
    </div>
  )
}
