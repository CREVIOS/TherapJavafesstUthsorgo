"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Calendar, Clock, Download, Eye, MapPin, Phone, Pill, Plus, Star, TestTube, Video } from "lucide-react"
import { format } from "date-fns"
import { useAuth } from "@/contexts/auth-context"
import { Skeleton } from "@/components/ui/skeleton"
import { apiGet, listPatientConsultations, listPatientTests, listPatientReports, type PatientConsultationLite, type PatientTest, type PatientReport, listPatientMedications, listPatientConsultationTests, type ConsultationTestInfo } from "@/lib/api"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import ConsultationDetailsDialog from "@/components/patient/consultation-details-dialog"

type ConsultationType = "video" | "phone" | "chat" | "emergency" | "in-person" | "audio" | "person"

type UpcomingConsultationVM = {
  id: string
  doctor: { name: string; specialty?: string; avatar?: string }
  date: string
  time: string
  type: ConsultationType
  status: string
  reason?: string
  meetingLink?: string
  notes?: string
  channel?: string
}

// Removed mock past consultations; rely solely on backend data

export function PatientConsultations() {
  const { state } = useAuth()
  const [, setUpcoming] = useState<UpcomingConsultationVM[]>([])
  const [providerMap, setProviderMap] = useState<Record<string, { name: string; specialty?: string; avatar?: string; email?: string; location?: string }>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [consultations, setConsultations] = useState<PatientConsultationLite[]>([])
  const [tests, setTests] = useState<PatientTest[]>([])
  const [reports, setReports] = useState<PatientReport[]>([])
  const [medicationsByConsultation, setMedicationsByConsultation] = useState<Record<string, any[]>>({})
  const [rpcTestsByConsultation, setRpcTestsByConsultation] = useState<Record<string, ConsultationTestInfo[]>>({})
  const [query, setQuery] = useState("")
  const [tab, setTab] = useState<"all" | "in-progress" | "completed">("all")

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      try {
        const appts = await apiGet<any[]>(`/appointments/patient/${state.user.id}/upcoming`)
        const uniqueProviderIds = Array.from(new Set((appts || []).map((a) => a.providerId).filter(Boolean)))
        const entries = await Promise.all(
          uniqueProviderIds.map(async (pid: string) => {
            try {
              const p = await apiGet<any>(`/providers/${pid}`)
              return [pid, { name: p?.name || "Provider", specialty: p?.specialization, avatar: p?.avatar || p?.avatarUrl || p?.avatar_url || p?.photoUrl || p?.photo_url, email: p?.email, location: p?.location }] as const
            } catch {
              return [pid, { name: "Provider", specialty: undefined, avatar: undefined }] as const
            }
          })
        )
        const map: Record<string, { name: string; specialty?: string; avatar?: string }> = {}
        for (const [k, v] of entries) map[k] = v
        setProviderMap(map)

        const mapped = (appts || []).map((appointment: any) => {
          const rawType = (appointment.consultationType ?? appointment.consultation_type ?? "VIDEO").toString().toUpperCase()
          const type: ConsultationType =
            rawType === "VIDEO" ? "video" :
            rawType === "AUDIO" ? "phone" :
            rawType === "CHAT" ? "chat" :
            rawType === "EMERGENCY" ? "emergency" : "person"
          const providerId = appointment.providerId ?? appointment.provider_id
          const meta = providerId ? map[String(providerId)] : undefined
          const nameCombined = [appointment.provider_first_name, appointment.provider_last_name].filter(Boolean).join(" ")
          const doctorName = meta?.name || appointment.provider?.name || appointment.provider_name || nameCombined || "Provider"
          const doctorSpecialty = meta?.specialty || appointment.provider?.specialization || appointment.provider_specialization
          return {
            id: String(appointment.id),
            doctor: {
              name: doctorName,
              specialty: doctorSpecialty,
              avatar: appointment.provider?.avatar,
            },
            date: appointment.appointment_date || appointment.appointmentDate || "",
            time: appointment.start_time || appointment.startTime || "",
            type,
            status: (appointment.status ?? "SCHEDULED").toString().toLowerCase(),
            channel: appointment.videoRoom || appointment.video_room,
          } as UpcomingConsultationVM
        })
        setUpcoming(mapped)
      } catch (error) {
        console.error("Failed to load upcoming consultations", error)
        setUpcoming([])
      }
    }

    load()
  }, [state.user?.id])

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      setLoading(true)
      setError(null)
      try {
        console.log('[Consultations] Loading data for patient', state.user.id)
        const [cons, pts, reps, meds, rpcTests] = await Promise.all([
          listPatientConsultations(state.user.id),
          listPatientTests(state.user.id),
          listPatientReports(state.user.id),
          listPatientMedications(state.user.id),
          listPatientConsultationTests(state.user.id)
        ])
        console.log('[Consultations] consultations:', cons)
        console.log('[Consultations] tests (legacy):', pts)
        console.log('[Consultations] reports:', reps)
        console.log('[Consultations] medications:', meds)
        console.log('[Consultations] rpcTests via backend:', rpcTests)
        setConsultations(cons)
        setTests(pts)
        setReports(reps)
        // Map RPC tests by consultation_id
        const rpcMap: Record<string, ConsultationTestInfo[]> = {}
        ;(rpcTests || []).forEach((t) => {
          const cid = String((t as any).consultation_id)
          if (!rpcMap[cid]) rpcMap[cid] = []
          rpcMap[cid].push(t)
        })
        console.log('[Consultations] rpcTestsByConsultation map:', rpcMap)
        setRpcTestsByConsultation(rpcMap)
        // Ensure provider metadata for consultations
        try {
          const consProviderIds = Array.from(new Set(cons.map(c => c.providerId).filter(Boolean)))
          const missing = consProviderIds.filter(pid => !providerMap[pid])
          if (missing.length > 0) {
            const entries = await Promise.all(missing.map(async (pid) => {
              try {
                const p = await apiGet<any>(`/providers/${pid}`)
                return [pid, { name: p?.name || `${p?.firstName || ''} ${p?.lastName || ''}`.trim() || 'Provider', specialty: p?.specialization, avatar: p?.avatar || p?.avatarUrl || p?.avatar_url || p?.photoUrl || p?.photo_url, email: p?.email, location: p?.location }] as const
              } catch {
                return [pid, { name: 'Provider', specialty: undefined, avatar: undefined }] as const
              }
            }))
            const updated: Record<string, { name: string; specialty?: string; avatar?: string; email?: string; location?: string }> = { ...providerMap }
            for (const [k, v] of entries) updated[k] = v
            setProviderMap(updated)
          }
        } catch {}
        // Map medications to consultation if consultationId exists
        const map: Record<string, any[]> = {}
        ;(meds as any[]).forEach((m: any) => {
          const cid = m.consultationId || m.consultation_id
          if (!cid) return
          if (!map[cid]) map[cid] = []
          map[cid].push(m)
        })
        setMedicationsByConsultation(map)
      } catch (e: any) {
        console.error('[Consultations] Load error:', e)
        setError(e?.message || 'Failed to load consultations')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [state.user?.id])

  const testsByConsultation = useMemo(() => {
    const map: Record<string, PatientTest[]> = {}
    tests.forEach(t => {
      const cid = (t as any).consultation_id
      if (!cid) return
      if (!map[cid]) map[cid] = []
      map[cid].push(t)
    })
    return map
  }, [tests])

  const reportsByConsultation = useMemo(() => {
    const map: Record<string, PatientReport[]> = {}
    reports.forEach(r => {
      const cid = (r as any).related_consultation_id
      if (!cid) return
      if (!map[cid]) map[cid] = []
      map[cid].push(r)
    })
    return map
  }, [reports])

  const safeDate = (v?: string | null) => {
    try { return v ? format(new Date(v), "MMM dd, yyyy HH:mm") : '-' } catch { return '-' }
  }

  const counts = useMemo(() => {
    const inProgress = consultations.filter(c => !c.consultationEnd).length
    const completed = consultations.filter(c => !!c.consultationEnd).length
    return { total: consultations.length, inProgress, completed }
  }, [consultations])

  const filteredConsultations = useMemo(() => {
    const q = query.trim().toLowerCase()
    return consultations.filter(c => {
      const isCompleted = !!c.consultationEnd
      if (tab === 'completed' && !isCompleted) return false
      if (tab === 'in-progress' && isCompleted) return false
      if (!q) return true
      const providerName = (providerMap[c.providerId]?.name || '').toLowerCase()
      const fields = [
        providerName,
        String(c.chiefComplaint || '').toLowerCase(),
        String(c.assessment || '').toLowerCase(),
        String(c.plan || '').toLowerCase(),
        String(c.consultationNotes || '').toLowerCase()
      ].join(' ')
      return fields.includes(q)
    })
  }, [consultations, providerMap, query, tab])

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Soothing Gradient Header */}
      <div className="rounded-2xl border border-slate-100 bg-gradient-to-r from-sky-50 to-indigo-50 p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">Consultations</h1>
            <p className="text-slate-600 mt-1">Manage your consultations and view medical reports</p>
          </div>
          <div className="shrink-0">
            <Button asChild className="shadow-sm hover:shadow transition-all">
              <Link href="/patient/appointments">
                <Plus className="mr-2 h-4 w-4" /> Book follow-up
              </Link>
            </Button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-white/60 backdrop-blur supports-[backdrop-filter]:bg-white/40 border border-white/60 p-3">
            <div className="text-xs text-slate-500">Total</div>
            <div className="text-lg font-semibold text-slate-900">{counts.total}</div>
          </div>
          <div className="rounded-xl bg-white/60 backdrop-blur supports-[backdrop-filter]:bg-white/40 border border-white/60 p-3">
            <div className="text-xs text-slate-500">In progress</div>
            <div className="text-lg font-semibold text-slate-900">{counts.inProgress}</div>
          </div>
          <div className="rounded-xl bg-white/60 backdrop-blur supports-[backdrop-filter]:bg-white/40 border border-white/60 p-3">
            <div className="text-xs text-slate-500">Completed</div>
            <div className="text-lg font-semibold text-slate-900">{counts.completed}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="grid grid-cols-3">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="in-progress">In progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="w-full sm:w-72">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by provider, note, or test"
            className="h-10"
          />
        </div>
      </div>

      {/* Dynamic data from backend */}
      <div className="space-y-4">
        {loading && (
          <div className="space-y-3">
            {[0,1,2].map((i) => (
              <Card key={i} className="border-0 shadow-sm rounded-2xl animate-pulse bg-gradient-to-br from-white to-slate-50">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2 w-full max-w-sm">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        {error && <Card className="border-red-200 bg-red-50"><CardContent className="p-4 text-sm text-red-700">{error}</CardContent></Card>}
        {!loading && !error && filteredConsultations.map((c) => (
          <div key={c.id}>
            <Card className="group relative overflow-hidden shadow-sm border-0 rounded-2xl transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 bg-gradient-to-br from-white to-slate-50">
              <div className={"absolute inset-y-0 left-0 w-1 sm:w-1.5 rounded-l-2xl transition-opacity " + (c.consultationEnd ? "bg-gradient-to-b from-emerald-300 to-emerald-400 opacity-70 group-hover:opacity-100" : "bg-gradient-to-b from-sky-300 to-indigo-400 opacity-70 group-hover:opacity-100")}></div>
              <CardHeader className="pb-2 rounded-t-2xl bg-gradient-to-r from-slate-50/80 to-transparent">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 ring-2 ring-slate-100 group-hover:ring-slate-200 transition-colors">
                      <AvatarImage src={providerMap[c.providerId]?.avatar || "/placeholder.svg"} />
                      <AvatarFallback>DR</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{providerMap[c.providerId]?.name || 'Consultation'}</CardTitle>
                      <div className="text-sm text-muted-foreground">{providerMap[c.providerId]?.specialty || ''}</div>
                      {providerMap[c.providerId]?.email && (
                        <div className="text-xs text-muted-foreground mt-1">{providerMap[c.providerId]?.email}</div>
                      )}
                      {providerMap[c.providerId]?.location && (
                        <div className="text-xs text-muted-foreground">{providerMap[c.providerId]?.location}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={"capitalize " + (c.consultationEnd ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-blue-50 text-blue-700 border-blue-200")}>{c.consultationEnd ? 'completed' : 'in-progress'}</Badge>
                    <ConsultationDetailsDialog
                      trigger={<Button variant="ghost" size="sm" className="hover:bg-slate-100">Details</Button>}
                      consultation={c}
                      providerMap={providerMap}
                      testsByConsultation={testsByConsultation}
                      rpcTestsByConsultation={rpcTestsByConsultation as any}
                      reportsByConsultation={reportsByConsultation}
                      medicationsByConsultation={medicationsByConsultation}
                    />
                  </div>
                </div>
              </CardHeader>
            </Card>
          </div>
        ))}
        {!loading && !error && filteredConsultations.length === 0 && (
          <Card className="overflow-hidden border-0 shadow-sm bg-gradient-to-br from-white to-slate-50">
            <div className="h-1 bg-gradient-to-r from-sky-300/70 to-indigo-400/70" />
            <CardContent className="p-8 text-center">
              <div className="mx-auto max-w-md space-y-3">
                <h3 className="text-lg font-semibold text-slate-900">No consultations yet</h3>
                <p className="text-sm text-slate-600">When you have a consultation, it will appear here. You can schedule a follow-up to get started.</p>
                <Button asChild className="mt-2">
                  <a href="/patient/appointments"><Plus className="mr-2 h-4 w-4" /> Book a follow-up</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Removed mock history UI */}
    </div>
  )
}
