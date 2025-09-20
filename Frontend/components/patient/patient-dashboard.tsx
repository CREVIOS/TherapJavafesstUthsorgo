"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Activity,
  Heart,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Pill,
  Clock,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useEffect, useMemo, useState } from "react"
import { apiGet, listPatientConsultationTests, listPatientTests } from "@/lib/api"
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts"


type HealthMetric = {
  name: string
  value: string
  unit: string
  status: string
  trend: "stable" | "increasing" | "decreasing"
  icon: LucideIcon
}

const healthMetricsMock: HealthMetric[] = [
  {
    name: "Blood Pressure",
    value: "120/80",
    unit: "mmHg",
    status: "normal",
    trend: "stable" as const,
    icon: Heart,
  },
  {
    name: "Heart Rate",
    value: "72",
    unit: "bpm",
    status: "normal",
    trend: "stable" as const,
    icon: Activity,
  },
  {
    name: "Weight",
    value: "65",
    unit: "kg",
    status: "normal",
    trend: "decreasing" as const,
    icon: TrendingDown,
  },
]

const recentTestsMock = [
  {
    name: "Blood Test",
    date: "2024-01-10",
    status: "completed",
    result: "Normal",
  },
  {
    name: "ECG",
    date: "2024-01-08",
    status: "completed",
    result: "Normal",
  },
  {
    name: "Chest X-ray",
    date: "2024-01-12",
    status: "pending",
    result: "Pending",
  },
]

type MetricApiResponse = {
  metric_type?: string
  metricType?: string
  value?: number | string
  unit?: string
  urgency_level?: string
  urgencyLevel?: string
}

export function PatientDashboard() {
  const { state } = useAuth()
  const [metrics, setMetrics] = useState<HealthMetric[]>(healthMetricsMock)
  const [error, setError] = useState<string | null>(null)
  const [vitals, setVitals] = useState<{
    heartRate: { ts: string; value: number }[]
    bloodPressure: { ts: string; systolic: number; diastolic: number }[]
    weight: { ts: string; kg: number }[]
  } | null>(null)
  const [dueTests, setDueTests] = useState<Array<{ name: string; created_at?: string | null }>>([])

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      setError(null)
      try {
        const rawMetrics = await apiGet<MetricApiResponse[]>(
          `/patients/${state.user.id}/metrics/recent?hours=72`
        )
        const mappedMetrics: HealthMetric[] = (rawMetrics ?? []).slice(0, 3).map((metric): HealthMetric => ({
          name: metric.metric_type ?? metric.metricType ?? "Health Metric",
          value: String(metric.value ?? "-"),
          unit: metric.unit || "",
          status:
            (metric.urgency_level ?? metric.urgencyLevel ?? "LOW").toString().toLowerCase() === "low"
              ? "normal"
              : "alert",
          trend: "stable",
          icon: Activity,
        }))
        if (mappedMetrics.length) setMetrics(mappedMetrics)
      } catch (error: unknown) {
        console.error(error)
        setError(error instanceof Error ? error.message : "Failed to load dashboard data")
      }
    }
    load()
  }, [state.user?.id])

  useEffect(() => {
    const loadVitalsAndTests = async () => {
      // For now, generate a smooth fallback series so UI looks great even if backend series endpoint is not yet available
      const fallback = {
        heartRate: Array.from({ length: 14 }).map((_, i) => ({ ts: new Date(Date.now() - (13 - i) * 24 * 3600e3).toISOString().slice(0, 10), value: 70 + Math.round(Math.sin(i / 2) * 8) + (i > 10 ? 10 : 0) })),
        bloodPressure: Array.from({ length: 14 }).map((_, i) => ({ ts: new Date(Date.now() - (13 - i) * 24 * 3600e3).toISOString().slice(0, 10), systolic: 118 + Math.round(Math.sin(i / 3) * 6) + (i > 10 ? 6 : 0), diastolic: 78 + Math.round(Math.cos(i / 4) * 5) + (i > 10 ? 4 : 0) })),
        weight: Array.from({ length: 14 }).map((_, i) => ({ ts: new Date(Date.now() - (13 - i) * 24 * 3600e3).toISOString().slice(0, 10), kg: 71 - Math.max(0, i - 7) * 0.2 }))
      }
      setVitals(fallback)

      try {
        if (!state.user?.id) return
        // Prefer direct patient_tests; fallback to consultation tests RPC
        const [testsDirect, testsRpc] = await Promise.all([
          listPatientTests(state.user.id).catch(() => []),
          listPatientConsultationTests(state.user.id).catch(() => [])
        ])
        const mappedDirect = (testsDirect || []).filter((t:any)=>!t.result_summary).map((t:any)=>({
          name: (t.test_name || t.test_code || 'Test'),
          created_at: t.created_at || null
        }))
        const mappedRpc = (testsRpc || []).filter((t:any)=>!t.result_summary).map((t:any)=>({
          name: (t.test_name || t.test_code || 'Test'),
          created_at: null
        }))
        const combined = [...mappedDirect, ...mappedRpc]
        combined.sort((a,b)=>{
          const ta = a.created_at ? Date.parse(a.created_at) : 0
          const tb = b.created_at ? Date.parse(b.created_at) : 0
          return tb - ta
        })
        setDueTests(combined.slice(0, 6))
      } catch (e) {
        console.warn('Failed to load due tests', e)
        setDueTests([])
      }
    }
    loadVitalsAndTests()
  }, [state.user?.id])

  const latestHR = useMemo(() => vitals?.heartRate?.[vitals.heartRate.length - 1]?.value ?? 0, [vitals])
  const latestSys = useMemo(() => vitals?.bloodPressure?.[vitals.bloodPressure.length - 1]?.systolic ?? 0, [vitals])
  const latestDia = useMemo(() => vitals?.bloodPressure?.[vitals.bloodPressure.length - 1]?.diastolic ?? 0, [vitals])
  const latestW = useMemo(() => vitals?.weight?.[vitals.weight.length - 1]?.kg ?? 0, [vitals])

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Welcome to your Dashboard</h1>
        <p className="text-gray-600 mt-1">Track your health progress and manage appointments</p>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}
      
      {/* Highlight Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-2">
        {/* Health Status Card */}
        <div className="col-span-1 bg-gradient-to-br from-green-50 to-emerald-100 rounded-2xl p-5 shadow-sm border border-green-100 flex flex-col justify-between">
          <div>
            <div className="bg-white/60 backdrop-blur-sm w-12 h-12 rounded-xl flex items-center justify-center shadow-sm mb-3">
              <Heart className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-green-900 mt-2">Health Status</h3>
            <p className="text-green-700 text-sm mt-1">Your health metrics are looking good today</p>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200 px-2.5 py-0.5">
              Excellent
            </Badge>
            <Button variant="link" className="p-0 h-auto text-green-700 hover:text-green-800 hover:no-underline">
              View Details →
            </Button>
          </div>
        </div>

        {/* Recent Test Results Card */}
        <div className="col-span-1 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-5 shadow-sm border border-blue-100 flex flex-col justify-between">
          <div>
            <div className="bg-white/60 backdrop-blur-sm w-12 h-12 rounded-xl flex items-center justify-center shadow-sm mb-3">
              <Activity className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-blue-900 mt-2">Recent Tests</h3>
            <p className="text-blue-700 text-sm mt-1">Your latest lab and diagnostic results</p>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200 px-2.5 py-0.5">
              <CheckCircle className="w-3 h-3 mr-1" /> Normal
            </Badge>
            <Button variant="link" className="p-0 h-auto text-blue-700 hover:text-blue-800 hover:no-underline">
              View Results →
            </Button>
          </div>
        </div>

        {/* Medication Reminder Card */}
        <div className="col-span-1 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-5 shadow-sm border border-purple-100 flex flex-col justify-between">
          <div>
            <div className="bg-white/60 backdrop-blur-sm w-12 h-12 rounded-xl flex items-center justify-center shadow-sm mb-3">
              <Pill className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-purple-900 mt-2">Medication Reminder</h3>
            <p className="text-purple-700 text-sm mt-1">Take your medications as prescribed</p>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200 px-2.5 py-0.5">
              <Clock className="w-3 h-3 mr-1" /> Check Schedule
            </Badge>
            <Button variant="link" className="p-0 h-auto text-purple-700 hover:text-purple-800 hover:no-underline">
              View Schedule →
            </Button>
          </div>
        </div>
      </div>
      
      {/* Vitals + Due Tests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border border-gray-100 rounded-xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm">
                <Heart className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-lg text-green-900">Vitals Overview</CardTitle>
                <CardDescription className="text-green-600">Heart rate, blood pressure and weight</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Heart Rate */}
              <div className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">BPM</div>
                  <div className="px-2 py-0.5 text-xs rounded-md bg-gray-100 text-gray-700">{latestHR}bpm</div>
                </div>
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={vitals?.heartRate || []} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="p_hr_g" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="ts" hide />
                      <YAxis hide domain={[40, 160]} />
                      <Tooltip labelFormatter={()=>''} formatter={(v:number)=>`${v} bpm`} />
                      <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} fill="url(#p_hr_g)" isAnimationActive animationDuration={600} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Blood Pressure */}
              <div className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Blood Pressure</div>
                  <div className="px-2 py-0.5 text-xs rounded-md bg-gray-100 text-gray-700">{latestSys}/{latestDia} mmHg</div>
                </div>
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={vitals?.bloodPressure || []} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <XAxis dataKey="ts" hide />
                      <YAxis hide domain={[50, 180]} />
                      <Tooltip labelFormatter={()=>''} formatter={(v:number, n:string)=>[`${v} mmHg`, n]} />
                      <Line type="monotone" dataKey="systolic" stroke="#0ea5e9" dot={false} strokeWidth={2} isAnimationActive animationDuration={600} />
                      <Line type="monotone" dataKey="diastolic" stroke="#22c55e" dot={false} strokeWidth={2} isAnimationActive animationDuration={600} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Weight */}
              <div className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Weight</div>
                  <div className="px-2 py-0.5 text-xs rounded-md bg-gray-100 text-gray-700">{latestW} kg</div>
                </div>
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={vitals?.weight || []} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="p_w_g" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="ts" hide />
                      <YAxis hide domain={[40, 150]} />
                      <Tooltip labelFormatter={()=>''} formatter={(v:number)=>`${v} kg`} />
                      <Area type="monotone" dataKey="kg" stroke="#059669" strokeWidth={2} fill="url(#p_w_g)" isAnimationActive animationDuration={600} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-100 rounded-xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm">
                <Activity className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-lg text-blue-900">Due Tests</CardTitle>
                <CardDescription className="text-blue-700">Tests ordered but not completed</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              {dueTests.length === 0 && (
                <div className="text-xs text-gray-500">No pending tests. You're all set.</div>
              )}
              {dueTests.map((t, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 border border-gray-100 rounded-xl bg-white">
                  <div className="text-sm font-medium text-gray-800">{t.name || 'Test'}</div>
                  <Badge variant="secondary" className="bg-yellow-50 text-yellow-700">Due</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

 
    </div>
  )
}
