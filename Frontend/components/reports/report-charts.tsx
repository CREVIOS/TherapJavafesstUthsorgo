"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line } from "recharts"

type DailyCount = { day: string, count: number }
type DailyNotifications = { day: string, total: number, delivered: number, failed: number, pending: number }

export function ReportCharts() {
  const [aptDaily, setAptDaily] = useState<DailyCount[]>([])
  const [hmDaily, setHmDaily] = useState<DailyCount[]>([])
  const [notifDaily, setNotifDaily] = useState<DailyNotifications[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        const [a, h, n] = await Promise.all([
          apiGet<DailyCount[]>(`/admin/stats/appointments/daily?days=30`),
          apiGet<DailyCount[]>(`/admin/stats/health-metrics/daily?days=30`),
          apiGet<DailyNotifications[]>(`/admin/stats/notifications/daily?days=30`),
        ])
        setAptDaily(a)
        setHmDaily(h)
        setNotifDaily(n)
      } catch {}
    }
    load()
  }, [])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Appointments (Last 30 days)</CardTitle>
          <CardDescription>Daily appointments count</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={{ count: { label: "Appointments", color: "hsl(var(--chart-1))" } }} className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={aptDaily} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aptGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area type="monotone" dataKey="count" stroke="hsl(var(--chart-1))" strokeWidth={2} fill="url(#aptGradient)" name="Appointments" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Health Metrics (Last 30 days)</CardTitle>
          <CardDescription>Daily health metric entries</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={{ count: { label: "Metrics", color: "hsl(var(--chart-2))" } }} className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hmDaily} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="hmGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area type="monotone" dataKey="count" stroke="hsl(var(--chart-2))" strokeWidth={2} fill="url(#hmGradient)" name="Metrics" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifications (Last 30 days)</CardTitle>
          <CardDescription>Delivered vs Failed vs Pending</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer className="h-[250px]" config={{ total: { label: "Total" }, delivered: { label: "Delivered" }, failed: { label: "Failed" }, pending: { label: "Pending" } }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={notifDaily}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="delivered" stackId="a" fill="hsl(var(--chart-1))" name="Delivered" />
                <Bar dataKey="failed" stackId="a" fill="#ef4444" name="Failed" />
                <Bar dataKey="pending" stackId="a" fill="#f59e0b" name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
