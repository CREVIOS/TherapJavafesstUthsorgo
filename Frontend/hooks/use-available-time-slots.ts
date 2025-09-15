import { useState, useEffect } from 'react'
import { apiGet } from '@/lib/api'

interface UseAvailableTimeSlotsProps {
  providerId: string | null
  selectedDate: Date | null
}

interface UseAvailableTimeSlotsReturn {
  timeSlots: string[]
  loading: boolean
  error: string | null
  refetch: () => void
}

export function useAvailableTimeSlots({ 
  providerId, 
  selectedDate 
}: UseAvailableTimeSlotsProps): UseAvailableTimeSlotsReturn {
  const [timeSlots, setTimeSlots] = useState<string[]>([])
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
      
      // Use the real availability endpoint
      const slots = await apiGet<string[]>(`/appointments/provider/${providerId}/availability/${dateString}`)
      setTimeSlots(slots || [])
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
