"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Calendar, 
  Brain, 
  Pill, 
  AlertTriangle, 
  CheckCircle,
  Activity,
  Clock
} from "lucide-react"

export function ReportStats() {
  const stats = [
    {
      title: "Total Patients",
      value: "247",
      change: "+12%",
      trend: "up",
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
      description: "Active patient records"
    },
    {
      title: "Appointments",
      value: "156",
      change: "+8%",
      trend: "up",
      icon: Calendar,
      color: "text-green-600",
      bgColor: "bg-green-100",
      description: "This month"
    },
    {
      title: "AI Diagnostics",
      value: "89",
      change: "+15%",
      trend: "up",
      icon: Brain,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
      description: "Completed analyses"
    },
    {
      title: "Avg. Wait Time",
      value: "14 min",
      change: "-5%",
      trend: "down",
      icon: Clock,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
      description: "Patient waiting time"
    },
    {
      title: "Critical Alerts",
      value: "3",
      change: "-25%",
      trend: "down",
      icon: AlertTriangle,
      color: "text-red-600",
      bgColor: "bg-red-100",
      description: "Requiring attention"
    },
    {
      title: "Success Rate",
      value: "87%",
      change: "+5%",
      trend: "up",
      icon: Activity,
      color: "text-green-600",
      bgColor: "bg-green-100",
      description: "Treatment outcomes"
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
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
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold tracking-tight">{stat.value}</div>
              <div className={`flex items-center text-xs font-medium rounded-full px-1.5 py-0.5 ${
                stat.trend === "up" 
                  ? "text-green-700 bg-green-100" 
                  : "text-red-700 bg-red-100"
              }`}>
                {stat.trend === "up" ? (
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-0.5" />
                )}
                {stat.change}
              </div>
            </div>
            
            <div className="h-1 w-full bg-gray-100 mt-3 rounded-full overflow-hidden">
              <div 
                className={`h-full ${
                  stat.trend === "up" ? "bg-green-500" : "bg-red-500"
                } group-hover:opacity-80 transition-all duration-500 ease-in-out`}
                style={{ 
                  width: stat.trend === "up" 
                    ? `${Math.min(parseInt(stat.change.replace('+', '').replace('%', '')) * 2, 100)}%` 
                    : `${Math.min(Math.abs(parseInt(stat.change.replace('-', '').replace('%', ''))) * 2, 100)}%` 
                }}
              ></div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
