"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Calendar,
  Clock,
  Pill,
  Activity,
  Heart,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Video,
  Phone,
  Plus,
  MessageSquare,
  AlertTriangle,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"

type AppointmentType = "video" | "phone" | "chat" | "emergency" | "in-person" | "audio" | "person"

type AppointmentVM = {
  id: string
  doctor: string
  specialty?: string
  date: string
  time: string
  type: AppointmentType
  avatar?: string
}

type Medication = { name: string; dosage: string; nextDose?: string; adherence?: number }
const currentMedicationsMock: Medication[] = [
  {
    name: "Lisinopril",
    dosage: "10mg",
    nextDose: "8:00 AM",
    adherence: 95,
  },
  {
    name: "Metformin",
    dosage: "500mg",
    nextDose: "8:00 PM",
    adherence: 88,
  },
]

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

type MedicationApiResponse = {
  medication_name?: string
  medicationName?: string
  dosage?: string
  frequency?: string
}

type MetricApiResponse = {
  metric_type?: string
  metricType?: string
  value?: number | string
  unit?: string
  urgency_level?: string
  urgencyLevel?: string
}

type AppointmentApiResponse = {
  id: string | number
  provider_name?: string
  provider?: { name?: string; specialization?: string; avatar?: string }
  provider_specialization?: string
  appointment_date?: string
  appointmentDate?: string
  start_time?: string
  startTime?: string
  consultation_type?: string
  consultationType?: string
  status?: string
}

const normalizeConsultationType = (value?: string | null): AppointmentType => {
  const raw = (value ?? "").toString().toUpperCase()
  switch (raw) {
    case "VIDEO":
      return "video"
    case "AUDIO":
      return "phone"
    case "CHAT":
      return "chat"
    case "EMERGENCY":
      return "emergency"
    case "PERSON":
    case "IN_PERSON":
    case "IN-PERSON":
      return "in-person"
    default:
      return "video"
  }
}

export function PatientDashboard() {
  const { state } = useAuth()
  const [medications, setMedications] = useState<Medication[]>(currentMedicationsMock)
  const [metrics, setMetrics] = useState<HealthMetric[]>(healthMetricsMock)
  const [error, setError] = useState<string | null>(null)
  const [appointments, setAppointments] = useState<AppointmentVM[]>([])

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      setError(null)
      try {
        const meds = await apiGet<MedicationApiResponse[]>(
          `/patients/${state.user.id}/medications/active`
        )
        const mappedMeds: Medication[] = (meds ?? []).map((med) => ({
          name: med.medication_name ?? med.medicationName ?? "Medication",
          dosage: med.dosage ?? "",
          frequency: med.frequency,
        }))
        setMedications(mappedMeds)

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

        const appts = await apiGet<AppointmentApiResponse[]>(
          `/appointments/patient/${state.user.id}/upcoming`
        )
        const mappedAppts: AppointmentVM[] = (appts ?? []).map((appointment) => ({
          id: String(appointment.id),
          doctor: appointment.provider_name || appointment.provider?.name || "Provider",
          specialty: appointment.provider_specialization || appointment.provider?.specialization,
          date: appointment.appointment_date || appointment.appointmentDate || "",
          time: appointment.start_time || appointment.startTime || "",
          type: normalizeConsultationType(appointment.consultation_type ?? appointment.consultationType),
          avatar: appointment.provider?.avatar,
        }))
        setAppointments(mappedAppts)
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

        {/* Upcoming Appointment Card */}
        <div className="col-span-1 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-5 shadow-sm border border-blue-100 flex flex-col justify-between">
          <div>
            <div className="bg-white/60 backdrop-blur-sm w-12 h-12 rounded-xl flex items-center justify-center shadow-sm mb-3">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-blue-900 mt-2">Next Appointment</h3>
            <p className="text-blue-700 text-sm mt-1">Dr. Sarah Johnson - Tomorrow at 10:00 AM</p>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200 px-2.5 py-0.5">
              <Video className="w-3 h-3 mr-1" /> Video Call
            </Badge>
            <Button variant="link" className="p-0 h-auto text-blue-700 hover:text-blue-800 hover:no-underline">
              Join Call →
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
            <p className="text-purple-700 text-sm mt-1">Take Lisinopril 10mg at 8:00 PM today</p>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200 px-2.5 py-0.5">
              <Clock className="w-3 h-3 mr-1" /> In 3 hours
            </Badge>
            <Button variant="link" className="p-0 h-auto text-purple-700 hover:text-purple-800 hover:no-underline">
              View Schedule →
            </Button>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Upcoming Appointments */}
          <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded-lg shadow-sm">
                    <Calendar className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg text-green-900">Upcoming Appointments</CardTitle>
                    <CardDescription className="text-green-600">Your scheduled consultations</CardDescription>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="text-green-700 border-green-200 hover:bg-green-50 hover:text-green-800">
                  View Calendar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-5">
                {appointments.length > 0 ? (
                  appointments.map((appointment) => (
                    <div 
                      key={appointment.id} 
                      className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 border border-gray-100 rounded-xl hover:border-green-100 hover:bg-green-50/30 transition-all duration-300"
                    >
                      <Avatar className="h-14 w-14 rounded-xl border-2 border-gray-100 shadow-sm hidden sm:flex">
                        <AvatarImage src={appointment.avatar || "/placeholder.svg"} />
                        <AvatarFallback className="bg-gradient-to-br from-green-100 to-green-200 text-green-700 text-lg font-medium">
                          {appointment.doctor
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{appointment.doctor}</h3>
                        <p className="text-sm text-gray-600">{appointment.specialty}</p>
                        <div className="flex flex-wrap items-center gap-4 mt-2">
                          <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full">
                            <Calendar className="w-3.5 h-3.5 text-gray-500" />
                            <span className="text-xs font-medium text-gray-700">{appointment.date}</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-full">
                            <Clock className="w-3.5 h-3.5 text-gray-500" />
                            <span className="text-xs font-medium text-gray-700">{appointment.time}</span>
                          </div>
                          {appointment.type === "video" && (
                            <div className="flex items-center gap-1.5 bg-blue-50 px-2.5 py-1 rounded-full">
                              <Video className="w-3.5 h-3.5 text-blue-500" />
                              <span className="text-xs font-medium text-blue-700">Video Call</span>
                            </div>
                          )}
                          {appointment.type === "phone" && (
                            <div className="flex items-center gap-1.5 bg-green-50 px-2.5 py-1 rounded-full">
                              <Phone className="w-3.5 h-3.5 text-green-500" />
                              <span className="text-xs font-medium text-green-700">Audio Call</span>
                            </div>
                          )}
                          {appointment.type === "chat" && (
                            <div className="flex items-center gap-1.5 bg-purple-50 px-2.5 py-1 rounded-full">
                              <MessageSquare className="w-3.5 h-3.5 text-purple-500" />
                              <span className="text-xs font-medium text-purple-700">Chat</span>
                            </div>
                          )}
                          {appointment.type === "emergency" && (
                            <div className="flex items-center gap-1.5 bg-red-50 px-2.5 py-1 rounded-full">
                              <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                              <span className="text-xs font-medium text-red-700">Emergency</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        className={`w-full sm:w-auto mt-2 sm:mt-0 rounded-lg shadow-sm ${
                          appointment.type === "video" 
                            ? "bg-blue-600 hover:bg-blue-700" 
                            : appointment.type === "phone"
                            ? "bg-green-600 hover:bg-green-700"
                            : appointment.type === "chat"
                            ? "bg-purple-600 hover:bg-purple-700"
                            : "bg-red-600 hover:bg-red-700"
                        }`}
                      >
                        {appointment.type === "video" ? "Join Call" : 
                         appointment.type === "phone" ? "Join Call" :
                         appointment.type === "chat" ? "Start Chat" :
                         "Emergency Call"}
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 border border-dashed border-gray-200 rounded-xl bg-gray-50">
                    <Calendar className="w-12 h-12 text-gray-300 mx-auto" />
                    <p className="text-gray-500 mt-4">No upcoming appointments</p>
                    <p className="text-gray-400 text-sm mt-1">Schedule your next consultation</p>
                  </div>
                )}
                
                <Button 
                  variant="outline" 
                  className="w-full bg-white border-green-100 text-green-700 hover:bg-green-50 hover:text-green-800 gap-2 py-5 mt-3 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  Book New Appointment
                </Button>
              </div>
            </CardContent>
          </Card>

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
        </div>

        {/* Right Column */}
        <div className="space-y-8">
          {/* Current Medications */}
          <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-gray-100 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded-lg shadow-sm">
                    <Pill className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg text-green-900">Current Medications</CardTitle>
                    <CardDescription className="text-green-600">Today&apos;s medication schedule</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-5">
                {medications.map((medication, index) => (
                  <div 
                    key={index} 
                    className="p-4 border border-gray-100 rounded-xl hover:border-green-100 hover:bg-green-50/30 transition-all duration-300"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">
                        {medication.name} <span className="text-gray-600">{medication.dosage}</span>
                      </h3>
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Active</Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-3 mb-3 px-3 py-2 bg-gray-50 rounded-lg">
                      <Clock className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-gray-700 font-medium">Next dose: {medication.nextDose}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-medium text-gray-700">Adherence</span>
                        <span className={`font-medium ${
                          (medication.adherence || 0) > 90 
                            ? "text-green-600" 
                            : (medication.adherence || 0) > 80 
                            ? "text-yellow-600" 
                            : "text-red-600"
                        }`}>
                          {medication.adherence}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            (medication.adherence || 0) > 90 
                              ? "bg-gradient-to-r from-green-500 to-green-600" 
                              : (medication.adherence || 0) > 80 
                              ? "bg-gradient-to-r from-yellow-400 to-yellow-500" 
                              : "bg-gradient-to-r from-red-400 to-red-500"
                          }`}
                          style={{ width: `${medication.adherence}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                
                <Button 
                  variant="outline" 
                  className="w-full bg-white border-green-100 text-green-700 hover:bg-green-50 hover:text-green-800 gap-2 py-2 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  View All Medications
                </Button>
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
      </div>
    </div>
  )
}
