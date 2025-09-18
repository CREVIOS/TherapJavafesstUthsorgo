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
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"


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
      
      {/* Health Metrics */}
      <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm">
                <Activity className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-lg text-green-900">Health Metrics</CardTitle>
                <CardDescription className="text-green-600">Your latest vital signs and measurements</CardDescription>
              </div>
            </div>
            <Button variant="outline" size="sm" className="text-green-700 border-green-200 hover:bg-green-50 hover:text-green-800">
              View Trends
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {(metrics).map((metric, index) => (
              <div 
                key={index} 
                className="p-5 border border-gray-100 rounded-xl hover:border-green-100 hover:bg-green-50/30 transition-all duration-300"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="bg-white p-2.5 rounded-lg shadow-sm border border-gray-50">
                    <metric.icon className="w-5 h-5 text-green-600" />
                  </div>
                  <Badge 
                    variant={metric.status === "normal" ? "outline" : "destructive"} 
                    className={metric.status === "normal" 
                      ? "bg-green-50 text-green-700 border-green-200" 
                      : ""
                    }
                  >
                    {metric.status}
                  </Badge>
                </div>
                <h3 className="font-medium text-gray-700 text-sm mb-1">{metric.name}</h3>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-gray-900">{metric.value}</span>
                  <span className="text-sm text-gray-500">{metric.unit}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-4 text-xs text-gray-500 font-medium">
                  {metric.trend === "stable" && (
                    <>
                      <div className="h-1.5 w-1.5 rounded-full bg-gray-300" />
                      <span>Stable</span>
                    </>
                  )}
                  {metric.trend === "increasing" && (
                    <>
                      <TrendingUp className="w-3.5 h-3.5 text-green-500" />
                      <span className="text-green-600">Improving</span>
                    </>
                  )}
                  {metric.trend === "decreasing" && (
                    <>
                      <TrendingDown className="w-3.5 h-3.5 text-red-500" />
                      <span className="text-red-600">Decreasing</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Test Results */}
      <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg shadow-sm">
                <Activity className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <CardTitle className="text-lg text-green-900">Recent Test Results</CardTitle>
                <CardDescription className="text-green-600">Your latest lab and diagnostic tests</CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {recentTestsMock.map((test, index) => (
              <div 
                key={index} 
                className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-green-100 hover:bg-green-50/30 transition-all duration-300"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg ${
                    test.status === "completed" 
                      ? "bg-green-50 text-green-600"
                      : "bg-yellow-50 text-yellow-600"
                  } flex items-center justify-center`}>
                    {test.status === "completed" 
                      ? <CheckCircle className="w-5 h-5" /> 
                      : <AlertCircle className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{test.name}</h3>
                    <p className="text-xs text-gray-500">{test.date}</p>
                  </div>
                </div>
                <Badge
                  variant={
                    test.result === "Normal" 
                      ? "outline" 
                      : test.result === "Pending" 
                      ? "secondary" 
                      : "destructive"
                  }
                  className={
                    test.result === "Normal" 
                      ? "bg-green-50 text-green-700 border-green-200" 
                      : test.result === "Pending"
                      ? "bg-gray-100 text-gray-600"
                      : ""
                  }
                >
                  {test.result}
                </Badge>
              </div>
            ))}
            
            <Button 
              variant="outline" 
              className="w-full bg-white border-green-100 text-green-700 hover:bg-green-50 hover:text-green-800 gap-2 py-2 rounded-lg mt-2"
            >
              View All Results
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
