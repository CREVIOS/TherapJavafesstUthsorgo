"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  Users, 
  Calendar, 
  Brain, 
  AlertTriangle
} from "lucide-react"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"

type Stat = {
  title: string
  value: string | number
  icon: any
  color: string
  bgColor: string
  description: string
}

export function ReportStats() {
  const [stats, setStats] = useState<Stat[]>([
    { title: "Total Patients", value: "—", icon: Users, color: "text-blue-600", bgColor: "bg-blue-100", description: "Active patient records" },
    { title: "Appointments Today", value: "—", icon: Calendar, color: "text-green-600", bgColor: "bg-green-100", description: "Scheduled today" },
    { title: "AI Diagnostics (24h)", value: "—", icon: Brain, color: "text-purple-600", bgColor: "bg-purple-100", description: "Completed analyses" },
    { title: "Critical Alerts", value: "—", icon: AlertTriangle, color: "text-red-600", bgColor: "bg-red-100", description: "Requiring attention" },
  ])

  useEffect(() => {
    const load = async () => {
      try {
        const [patients, apptsToday, criticalAlerts, aiCount] = await Promise.all([
          apiGet<number>(`/users/stats/patients/active-count`).catch(() => 0),
          apiGet<number>(`/appointments/stats/today-count`).catch(() => 0),
          apiGet<number>(`/provider-dashboard/stats/alerts/critical`).catch(() => 0),
          apiGet<number>(`/diagnostics/stats/recent-count?hours=24`).catch(() => 0),
        ])
        setStats([
          { title: "Total Patients", value: patients, icon: Users, color: "text-blue-600", bgColor: "bg-blue-100", description: "Active patient records" },
          { title: "Appointments Today", value: apptsToday, icon: Calendar, color: "text-green-600", bgColor: "bg-green-100", description: "Scheduled today" },
          { title: "AI Diagnostics (24h)", value: aiCount, icon: Brain, color: "text-purple-600", bgColor: "bg-purple-100", description: "Completed analyses" },
          { title: "Critical Alerts", value: criticalAlerts, icon: AlertTriangle, color: "text-red-600", bgColor: "bg-red-100", description: "Requiring attention" },
        ])
      } catch {}
    }
    load()
  }, [])

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {stats.map((stat, index) => (
        <Card 
          key={index} 
          className="overflow-hidden transition-all duration-200 hover:shadow-md group"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <CardDescription className="text-xs mt-1">{stat.description}</CardDescription>
            </div>
            <div className={`p-2 rounded-full ${stat.bgColor}`}>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </div>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="text-2xl font-bold tracking-tight">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
