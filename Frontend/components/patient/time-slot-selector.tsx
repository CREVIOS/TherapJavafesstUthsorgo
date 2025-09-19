"use client"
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
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center py-12 bg-gradient-to-br from-white to-blue-50/30 rounded-xl border border-blue-100/30 shadow-inner"
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
          transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
        >
          <Clock className="h-16 w-16 text-blue-300 mx-auto mb-6 drop-shadow-md" />
        </motion.div>
        <h3 className="text-xl font-semibold text-gray-800 mb-3">Select a Date First</h3>
        <p className="text-gray-600 max-w-sm mx-auto">
          Please choose an appointment date to view available time slots
        </p>
      </motion.div>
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
            <Skeleton key={index} className="h-24 w-full rounded-2xl animate-pulse" />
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
        <Alert className="border-red-200 bg-red-50/80 backdrop-blur-sm rounded-xl shadow-md">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700">
            {error}
          </AlertDescription>
        </Alert>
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
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center py-16 border border-dashed border-gray-200/80 rounded-2xl bg-gradient-to-br from-gray-50/60 to-gray-100/30 backdrop-blur-sm shadow-inner"
        >
          <motion.div 
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
            className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
          >
            <Clock className="h-10 w-10 text-gray-400" />
          </motion.div>
          <h3 className="text-xl font-semibold text-gray-700 mb-3">No Available Slots</h3>
          <p className="text-gray-500 max-w-md mx-auto">
            No time slots are available for the selected date. Please try another date or contact the clinic directly.
          </p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex items-center justify-between"
      >
        <div className="space-y-1">
          <h3 className="text-xl font-semibold bg-clip-text text-transparent bg-gradient-to-r from-blue-800 to-blue-600">Available Time Slots</h3>
          <p className="text-sm text-gray-600">Choose your preferred appointment time</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-emerald-50/90 text-emerald-700 border-emerald-200/80 px-3.5 py-2 text-sm font-medium shadow-sm backdrop-blur-sm">
            <div className="flex items-center">
              <div className="w-2.5 h-2.5 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full mr-2.5 animate-pulse shadow-inner"></div>
              {cleanedSlots.length} slot{cleanedSlots.length !== 1 ? 's' : ''} available
            </div>
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="h-9 px-4 border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-300 shadow-sm hover:shadow rounded-lg"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="flex flex-wrap gap-4">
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
                  "h-auto p-4 w-32 flex flex-col items-center justify-center gap-3 transition-all duration-300 group relative overflow-hidden rounded-xl backdrop-blur-sm",
                  isSelected
                    ? "bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-xl shadow-blue-500/25 border-blue-500 scale-105"
                    : "border-gray-200/80 hover:border-blue-300/80 hover:bg-gradient-to-br hover:from-blue-50/80 hover:to-blue-100/80 hover:text-blue-700 hover:shadow-lg hover:shadow-blue-500/10 bg-white/70"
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
                    "text-xs px-3 py-1.5 font-medium transition-all duration-300 shadow-sm",
                    isSelected
                      ? "bg-white/30 text-white border-white/40 backdrop-blur-sm ring-2 ring-white/10"
                      : "bg-gray-100/80 text-gray-600 border-gray-200/80 group-hover:bg-blue-100/90 group-hover:text-blue-600 group-hover:border-blue-200/90 backdrop-blur-sm"
                  )}
                >
                  {duration} min
                </Badge>
              </Button>
            </motion.div>
          )
        })}
      </motion.div>
    </div>
  )
}
