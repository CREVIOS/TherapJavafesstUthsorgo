import { useState, useEffect } from 'react'
import { apiGet } from '@/lib/api'

interface UseAvailableTimeSlotsProps {
  providerId: string | null
  selectedDate: Date | null
}

export interface AvailableSlot {
  startTime: string
  endTime: string
  durationMinutes: number
}

interface UseAvailableTimeSlotsReturn {
  timeSlots: AvailableSlot[]
  loading: boolean
  error: string | null
  refetch: () => void
}

export function useAvailableTimeSlots({ 
  providerId, 
  selectedDate 
}: UseAvailableTimeSlotsProps): UseAvailableTimeSlotsReturn {
  const [timeSlots, setTimeSlots] = useState<AvailableSlot[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTimeSlots = async () => {
    if (!providerId || !selectedDate) {
      setTimeSlots([])
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Build YYYY-MM-DD using local date parts to avoid timezone shifting
      const dateString = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`
      
      // Use the real availability endpoint (now returns objects with duration)
      const slots = await apiGet<AvailableSlot[]>(`/appointments/provider/${providerId}/availability/${dateString}`)
      setTimeSlots(Array.isArray(slots) ? slots : [])
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch available time slots')
      setTimeSlots([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTimeSlots()
  }, [providerId, selectedDate])

  return {
    timeSlots,
    loading,
    error,
    refetch: fetchTimeSlots
  }
}
