import { useState, useEffect } from 'react'
import { getProviderSchedulesPublic, type WeeklySchedule } from '@/lib/api'

export interface DoctorAvailability {
  availableWeekdays: number[] // Array of weekdays (1-7) that doctor is available
  schedules: WeeklySchedule[]
  loading: boolean
  error: string | null
}

export function useDoctorAvailability(doctorId: string | null) {
  const [availability, setAvailability] = useState<DoctorAvailability>({
    availableWeekdays: [],
    schedules: [],
    loading: false,
    error: null
  })

  useEffect(() => {
    if (!doctorId) {
      setAvailability({
        availableWeekdays: [],
        schedules: [],
        loading: false,
        error: null
      })
      return
    }

    const fetchDoctorAvailability = async () => {
      setAvailability(prev => ({ ...prev, loading: true, error: null }))
      
      try {
        const schedules = await getProviderSchedulesPublic(doctorId)
        
        // Extract unique weekdays from schedules
        const availableWeekdays = Array.from(
          new Set(schedules.map(schedule => schedule.dayOfWeek))
        ).sort((a, b) => a - b)
        
        setAvailability({
          availableWeekdays,
          schedules,
          loading: false,
          error: null
        })
      } catch (error) {
        console.error('Error fetching doctor availability:', error)
        setAvailability({
          availableWeekdays: [],
          schedules: [],
          loading: false,
          error: error instanceof Error ? error.message : 'Failed to fetch doctor availability'
        })
      }
    }

    fetchDoctorAvailability()
  }, [doctorId])

  return availability
}
