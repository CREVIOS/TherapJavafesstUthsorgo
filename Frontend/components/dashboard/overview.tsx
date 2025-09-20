"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Brain, Pill, AlertTriangle, Users, Plus, HeartPulse } from "lucide-react"
import { useMedical } from "@/contexts/medical-context"
import { useAuth } from "@/contexts/auth-context"
import { useEffect, useMemo, useState } from "react"
import { apiGet, listProviderPatientRows } from "@/lib/api"
import Link from "next/link"
import type { Route } from "next"
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"

export function DashboardOverview() {
  const { state } = useMedical()
  const { state: auth } = useAuth()
  const [activeMedsCount, setActiveMedsCount] = useState<number | null>(null)
  const [providerPatients, setProviderPatients] = useState<Array<{ patient_id: string; patient_name: string }>>([])
  const [vitals, setVitals] = useState<{
    heartRate: { ts: string; value: number }[]
    bloodPressure: { ts: string; systolic: number; diastolic: number }[]
    weight: { ts: string; kg: number }[]
  } | null>(null)
  const [dueTests, setDueTests] = useState<Array<{ patient_id: string; patient_name: string; test_name: string | null }>>([])

  useEffect(() => {
    const load = async () => {
      // Use a helper function to safely fetch data with fallbacks
      const safeFetch = async <T,>(endpoint: string, fallback: T): Promise<T> => {
        try {
          return await apiGet<T>(endpoint);
        } catch (error) {
          console.error(`Error fetching ${endpoint}:`, error);
          return fallback;
        }
      };

      // Fetch each data point separately with error handling
      const medsCount = await safeFetch<number>(
        `/provider-dashboard/stats/medications/active`, 
        state.medications.filter((med) => med.status === "active").length
      );
      
      setActiveMedsCount(medsCount);
      // Patients tied to this provider (via latest completed appointment rows)
      if (auth.user?.id) {
        try {
          const rows = await listProviderPatientRows(auth.user.id)
          setProviderPatients(rows.map(r => ({ patient_id: r.patient_id, patient_name: r.patient_name })))
        } catch (e) {
          console.warn('Failed to load provider patients', e)
          setProviderPatients([])
        }
      }
    };
    
    load();
  }, [auth.user?.id, state.medications, state.alerts])

  useEffect(() => {
    const loadVitalsAndDueTests = async () => {
      // Build vitals across provider's patients (limit to first 5 to keep chart readable)
      if (!providerPatients || providerPatients.length === 0) {
        setVitals(null)
        return
      }
      try {
        const selected = providerPatients.slice(0, 5)
        const series = await Promise.all(selected.map(async p => {
          // Pull recent metrics for each patient (~7 days)
          const items = await apiGet<any[]>(`/patients/${p.patient_id}/metrics/recent?hours=168`).catch(() => [])
          const toDate = (x: any) => {
            const raw = x?.recorded_at || x?.recordedAt || x?.created_at || x?.createdAt || x?.time || x?.ts
            const d = raw ? new Date(raw) : new Date()
            const yyyy = d.getFullYear()
            const mm = String(d.getMonth() + 1).padStart(2, '0')
            const dd = String(d.getDate()).padStart(2, '0')
            return `${yyyy}-${mm}-${dd}`
          }
          const hr = items.filter(it => /heart\s*rate/i.test(String(it.metric_type || it.metricType || '')))
            .map(it => ({ ts: toDate(it), value: Number(it.value) }))
          const sys = items.filter(it => /systolic/i.test(String(it.metric_type || it.metricType || '')))
            .map(it => ({ ts: toDate(it), value: Number(it.value) }))
          const dia = items.filter(it => /diastolic/i.test(String(it.metric_type || it.metricType || '')))
            .map(it => ({ ts: toDate(it), value: Number(it.value) }))
          const wt = items.filter(it => /weight/i.test(String(it.metric_type || it.metricType || '')))
            .map(it => ({ ts: toDate(it), value: Number(it.value) }))
          return { patient: p, hr, sys, dia, wt }
        }))

        // Combine per-metric into single chart datasets by union of dates
        const unionDates = (arrs: Array<Array<{ ts: string; value: number }>>): string[] => {
          const set = new Set<string>()
          arrs.forEach(a => a.forEach(p => set.add(p.ts)))
          return Array.from(set).sort()
        }

        const datesHR = unionDates(series.map(s => s.hr))
        const datesBP = unionDates(series.map(s => [...s.sys, ...s.dia]))
        const datesW = unionDates(series.map(s => s.wt))

        const hrData = datesHR.map(ts => {
          const entry: any = { ts }
          series.forEach((s, idx) => {
            const point = s.hr.find(p => p.ts === ts)
            entry[`p${idx}`] = point?.value ?? null
            entry[`p${idx}_name`] = s.patient.patient_name
          })
          return entry
        })
        const bpData = datesBP.map(ts => {
          const entry: any = { ts }
          series.forEach((s, idx) => {
            const pSys = s.sys.find(p => p.ts === ts)?.value ?? null
            const pDia = s.dia.find(p => p.ts === ts)?.value ?? null
            entry[`p${idx}_sys`] = pSys
            entry[`p${idx}_dia`] = pDia
            entry[`p${idx}_name`] = s.patient.patient_name
          })
          return entry
        })
        const wData = datesW.map(ts => {
          const entry: any = { ts }
          series.forEach((s, idx) => {
            const point = s.wt.find(p => p.ts === ts)
            entry[`p${idx}`] = point?.value ?? null
            entry[`p${idx}_name`] = s.patient.patient_name
          })
          return entry
        })

        setVitals({
          heartRate: hrData as any,
          bloodPressure: bpData as any,
          weight: wData as any,
        } as any)
      } catch (e) {
        console.warn('Vitals load failed', e)
        setVitals(null)
      }

      // Removed due tests section
    }
    loadVitalsAndDueTests()
  }, [auth.user?.id, providerPatients])

  const activeMedications = activeMedsCount ?? state.medications.filter((med) => med.status === "active").length
  // Build quick latest badges using last non-null across first series as hint
  const latestHR = useMemo(() => {
    const last = (vitals as any)?.heartRate?.[((vitals as any)?.heartRate?.length || 1) - 1]
    if (!last) return 0
    const key = Object.keys(last).find(k => /^p\d+$/.test(k)) as string | undefined
    return key ? (last[key] ?? 0) : 0
  }, [vitals])
  const latestSys = useMemo(() => {
    const last = (vitals as any)?.bloodPressure?.[((vitals as any)?.bloodPressure?.length || 1) - 1]
    if (!last) return 0
    const key = Object.keys(last).find(k => /^p\d+_sys$/.test(k)) as string | undefined
    return key ? (last[key] ?? 0) : 0
  }, [vitals])
  const latestDia = useMemo(() => {
    const last = (vitals as any)?.bloodPressure?.[((vitals as any)?.bloodPressure?.length || 1) - 1]
    if (!last) return 0
    const key = Object.keys(last).find(k => /^p\d+_dia$/.test(k)) as string | undefined
    return key ? (last[key] ?? 0) : 0
  }, [vitals])
  const latestW = useMemo(() => {
    const last = (vitals as any)?.weight?.[((vitals as any)?.weight?.length || 1) - 1]
    if (!last) return 0
    const key = Object.keys(last).find(k => /^p\d+$/.test(k)) as string | undefined
    return key ? (last[key] ?? 0) : 0
  }, [vitals])

  // Derived alerts from latest readings
  const derivedAlerts = useMemo(() => {
    const alerts: Array<{ patient: string; message: string; severity: 'high' | 'warning' }> = []
    const lastBP = (vitals as any)?.bloodPressure?.[((vitals as any)?.bloodPressure?.length || 1) - 1]
    const lastHR = (vitals as any)?.heartRate?.[((vitals as any)?.heartRate?.length || 1) - 1]
    if (lastBP) {
      Object.keys(lastBP).forEach(k => {
        if (/^p\d+_sys$/.test(k)) {
          const base = k.replace('_sys','')
          const sys = Number(lastBP[k])
          const dia = Number(lastBP[`${base}_dia`])
          const name = lastBP[`${base}_name`] as string
          if ((sys && sys >= 140) || (dia && dia >= 90)) {
            alerts.push({ patient: name, message: `Hypertension: ${sys || '-'} / ${dia || '-'} mmHg`, severity: 'high' })
          }
        }
      })
    }
    if (lastHR) {
      Object.keys(lastHR).forEach(k => {
        if (/^p\d+$/.test(k)) {
          const val = Number(lastHR[k])
          const name = lastHR[`${k}_name`] as string
          if (val && val >= 110) alerts.push({ patient: name, message: `Tachycardia: ${val} bpm`, severity: 'warning' })
        }
      })
    }
    return alerts.slice(0, 6)
  }, [vitals])

  return (
    <div className="space-y-6">
      {/* Header - clean, bordered, no shadow */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 mb-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="animate-fade-in">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 tracking-tight">
              Good morning, Dr. {auth.user?.name?.split(' ')[0]}
            </h1>
            <p className="text-base md:text-lg text-gray-700">
              Here's your overview for today,{" "}
              <span className="font-medium">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 w-full md:w-auto mt-4 md:mt-0">
            <Button asChild className="bg-blue-600 hover:bg-blue-700 shadow-none transition-colors duration-200 w-full sm:w-auto">
              <Link href={"/doctor/diagnostics" as Route} className="flex items-center px-1 py-0.5">
                <span className="p-1 bg-blue-500/20 rounded-full mr-2 backdrop-blur-md">
                  <Brain className="w-4 h-4" />
                </span>
                New Diagnosis
              </Link>
            </Button>
            <Button variant="outline" asChild className="border-blue-200 text-blue-700 hover:text-blue-800 hover:bg-blue-50 shadow-none transition-colors duration-200 w-full sm:w-auto">
              <Link href="/doctor/appointments" className="flex items-center px-1 py-0.5">
                <span className="p-1 bg-blue-500/10 rounded-full mr-2">
                  <Plus className="w-4 h-4" />
                </span>
                Add Appointment
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="overflow-hidden group border border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium">Active Patients</CardTitle>
            <div className="p-2.5 rounded-full bg-blue-50">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center">{providerPatients.length}</div>
            <p className="text-xs text-muted-foreground mt-2">Linked to your appointments</p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden group border border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium">Active Medications</CardTitle>
            <div className="p-2.5 rounded-full bg-indigo-50">
              <Pill className="h-4 w-4 text-indigo-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center">{activeMedications}</div>
            <p className="text-xs text-muted-foreground mt-2">Across all patients</p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden group border border-slate-200 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium">Alerts</CardTitle>
            <div className="p-2.5 rounded-full bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center">{derivedAlerts.length}</div>
            <div className="mt-3 space-y-2">
              {derivedAlerts.map((a, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-slate-700">{a.patient}</span>
                  <span className={a.severity === 'high' ? 'text-red-600' : 'text-amber-600'}>{a.message}</span>
                </div>
              ))}
              {derivedAlerts.length === 0 && (
                <p className="text-xs text-muted-foreground">No critical vital alerts.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vitals Overview */}
      <div className="grid grid-cols-1 gap-6">
        <Card className="border border-slate-200 bg-white overflow-hidden">
          <CardHeader className="bg-white border-b border-slate-100/80">
            <CardTitle className="flex items-center gap-2.5 text-slate-800">
              <div className="p-2 rounded-md bg-rose-100 text-rose-700">
                <HeartPulse className="w-5 h-5" />
              </div>
              Vitals Overview
            </CardTitle>
            <CardDescription>Heart rate, blood pressure and weight trends</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Heart Rate (multi-series) */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-slate-600">BPM</div>
                  <div className="px-2 py-0.5 text-xs rounded-md bg-slate-100 text-slate-700">
                    {latestHR}bpm
                  </div>
                </div>
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={vitals as any ? (vitals as any).heartRate : []} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <XAxis dataKey="ts" hide />
                      <YAxis hide domain={[40, 180]} />
                      <Tooltip labelFormatter={()=>''} formatter={(v:any, name:any, props:any) => {
                        // name like p0, find _name
                        const base = String(name)
                        const patient = props?.payload?.[`${base}_name`] || 'Patient'
                        return [`${v} bpm`, patient]
                      }} />
                      {Array.from({ length: Math.min(5, providerPatients.length) }).map((_, idx) => (
                        <Line key={idx} type="monotone" dataKey={`p${idx}`} stroke={['#2563eb','#ef4444','#10b981','#f59e0b','#8b5cf6'][idx % 5]} dot={false} strokeWidth={2} isAnimationActive animationDuration={600} name={`p${idx}`} />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Blood Pressure (multi-series) */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-slate-600">Blood Pressure</div>
                  <div className="px-2 py-0.5 text-xs rounded-md bg-slate-100 text-slate-700">
                    {latestSys}/{latestDia} mmHg
                  </div>
                </div>
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={(vitals as any) ? (vitals as any).bloodPressure : []} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <XAxis dataKey="ts" hide />
                      <YAxis hide domain={[50, 180]} />
                      <Tooltip labelFormatter={()=>''} formatter={(v:any, name:any, props:any) => {
                        const base = String(name).replace(/_(sys|dia)$/,'')
                        const label = /sys$/.test(String(name)) ? 'Systolic' : 'Diastolic'
                        const patient = props?.payload?.[`${base}_name`] || 'Patient'
                        return [`${v} mmHg`, `${patient} • ${label}`]
                      }} />
                      {Array.from({ length: Math.min(5, providerPatients.length) }).map((_, idx) => (
                        <>
                          <Line key={`s${idx}`} type="monotone" dataKey={`p${idx}_sys`} stroke={['#0ea5e9','#ef4444','#10b981','#f59e0b','#8b5cf6'][idx % 5]} dot={false} strokeWidth={2} isAnimationActive animationDuration={600} name={`p${idx}_sys`} />
                          <Line key={`d${idx}`} type="monotone" dataKey={`p${idx}_dia`} stroke={['#22c55e','#fb7185','#06b6d4','#a855f7','#84cc16'][idx % 5]} dot={false} strokeWidth={2} isAnimationActive animationDuration={600} name={`p${idx}_dia`} />
                        </>
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
            </div>
              </div>

              {/* Weight (multi-series) */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-slate-600">Weight</div>
                  <div className="px-2 py-0.5 text-xs rounded-md bg-slate-100 text-slate-700">
                    {latestW} kg
                  </div>
                </div>
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={(vitals as any) ? (vitals as any).weight : []} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <XAxis dataKey="ts" hide />
                      <YAxis hide domain={[40, 150]} />
                      <Tooltip labelFormatter={()=>''} formatter={(v:any, name:any, props:any) => {
                        const base = String(name)
                        const patient = props?.payload?.[`${base}_name`] || 'Patient'
                        return [`${v} kg`, patient]
                      }} />
                      {Array.from({ length: Math.min(5, providerPatients.length) }).map((_, idx) => (
                        <Line key={idx} type="monotone" dataKey={`p${idx}`} stroke={['#10b981','#ef4444','#3b82f6','#f59e0b','#8b5cf6'][idx % 5]} dot={false} strokeWidth={2} isAnimationActive animationDuration={600} name={`p${idx}`} />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
            </div>
            </div>
          </CardContent>
        </Card>

        {/* Right column left empty intentionally for future widgets */}
      </div>

      {/* Removed Due Tests and Recent AI Diagnostics as requested */}
    </div>
  )
}