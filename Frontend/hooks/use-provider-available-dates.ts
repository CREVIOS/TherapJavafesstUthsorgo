import { useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/api'
import type { AvailableSlot } from './use-available-time-slots'

function toDateStringLocal(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function useProviderAvailableDates(providerId: string | null, daysAhead: number = 30) {
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false
    const fetchDates = async () => {
      if (!providerId) {
        setAvailableDates(new Set())
        return
      }
      setLoading(true)
      setError(null)

      try {
        const today = new Date()
        const requests: Array<Promise<{ date: string; hasSlots: boolean }>> = []
        for (let i = 0; i <= daysAhead; i++) {
          const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
          const dateStr = toDateStringLocal(d)
          requests.push(
            apiGet<AvailableSlot[]>(`/appointments/provider/${providerId}/availability/${dateStr}`)
              .then(slots => ({ date: dateStr, hasSlots: Array.isArray(slots) && slots.length > 0 }))
              .catch(() => ({ date: dateStr, hasSlots: false }))
          )
        }
        const results = await Promise.all(requests)
        if (isCancelled) return

        const next = new Set<string>()
        for (const r of results) {
          if (r.hasSlots) next.add(r.date)
        }
        setAvailableDates(next)
      } catch (e: any) {
        if (!isCancelled) setError(e?.message || 'Failed to load available dates')
      } finally {
        if (!isCancelled) setLoading(false)
      }
    }

    fetchDates()
    return () => {
      isCancelled = true
    }
  }, [providerId, daysAhead])

  const hasDate = useMemo(() => (date: Date) => {
    const key = toDateStringLocal(date)
    return availableDates.has(key)
  }, [availableDates])

  return { availableDates, hasDate, loading, error }
}


