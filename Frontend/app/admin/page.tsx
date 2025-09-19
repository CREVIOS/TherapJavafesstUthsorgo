"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Users, 
  Stethoscope, 
  User, 
  Shield, 
  Activity, 
  AlertTriangle, 
  Calendar,
  Clock,
  CheckCircle2,
  Database,
  Server,
  RefreshCw,
  Eye,
  ArrowRight,
  TrendingUp,
  Zap,
  BarChart3
} from "lucide-react"
import { useState, useEffect } from "react"
import { apiGet } from "@/lib/api"
import { Skeleton } from "@/components/ui/skeleton"
import Link from "next/link"

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [metrics, setMetrics] = useState<{
    totalUsers: number
    activeUsers: number
    totalProviders: number
    totalPatients: number
    activeAppointments: number
    emergencyAlerts: number
    systemHealth: {
      status: string
      uptime: string
      responseTime: number
    }
  } | null>(null)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch dashboard metrics from backend
      const response = await apiGet('/admin/dashboard/metrics')
      
      if (response && typeof response === 'object') {
        setMetrics({
          totalUsers: response.totalUsers || 0,
          activeUsers: response.activeUsers || 0,
          totalProviders: response.totalProviders || 0,
          totalPatients: response.totalPatients || 0,
          activeAppointments: response.activeAppointments || 0,
          emergencyAlerts: response.emergencyAlerts || 0,
          systemHealth: response.systemHealth || {
            status: 'UNKNOWN',
            uptime: '0%',
            responseTime: 0
          }
        })
      } else {
        throw new Error('Invalid response format from server')
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error)
      setError(error instanceof Error ? error.message : 'Failed to load dashboard data')
      setMetrics(null)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadDashboardData()
    setRefreshing(false)
  }

  return (
    <AdminLayout 
      title="Admin Dashboard" 
      description="System overview and key metrics"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-gray-900 via-blue-800 to-purple-800 bg-clip-text text-transparent">
              Welcome back, Admin
            </h1>
            <p className="text-muted-foreground text-lg">
              Here's what's happening with your healthcare platform today.
            </p>
          </div>
          <Button 
            onClick={handleRefresh} 
            disabled={refreshing}
            variant="outline"
            className="gap-2 hover:shadow-lg transition-all duration-300 hover:scale-105 border-2 hover:border-blue-300"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>

        {/* Error State */}
        {error && (
          <Card className="border-l-4 border-l-red-500 animate-in fade-in slide-in-from-left-4 duration-500 shadow-lg bg-gradient-to-r from-red-50 to-orange-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-red-100 animate-pulse">
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <p className="font-medium text-red-700">Failed to load dashboard data</p>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                </div>
                <Button 
                  onClick={loadDashboardData} 
                  variant="outline" 
                  size="sm"
                  className="gap-2 hover:shadow-md transition-all duration-300 hover:scale-105 border-red-200 hover:border-red-300"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 via-white to-blue-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                    <TrendingUp className="h-3 w-3 text-green-500" />
                  </div>
                  {loading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : metrics ? (
                    <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                      {metrics.totalUsers.toLocaleString()}
                    </p>
                  ) : (
                    <p className="text-3xl font-bold text-muted-foreground">--</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {metrics ? `${metrics.activeUsers} active` : '-- active'}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 group-hover:from-blue-200 group-hover:to-blue-300 transition-all duration-300">
                  <Users className="h-8 w-8 text-blue-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-green-500 bg-gradient-to-br from-green-50 via-white to-green-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Providers</p>
                    <Zap className="h-3 w-3 text-green-500" />
                  </div>
                  {loading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : metrics ? (
                    <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
                      {metrics.totalProviders}
                    </p>
                  ) : (
                    <p className="text-3xl font-bold text-muted-foreground">--</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Healthcare professionals
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-green-100 to-green-200 group-hover:from-green-200 group-hover:to-green-300 transition-all duration-300">
                  <Stethoscope className="h-8 w-8 text-green-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 via-white to-purple-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Patients</p>
                    <BarChart3 className="h-3 w-3 text-purple-500" />
                  </div>
                  {loading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : metrics ? (
                    <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
                      {metrics.totalPatients.toLocaleString()}
                    </p>
                  ) : (
                    <p className="text-3xl font-bold text-muted-foreground">--</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Registered patients
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 group-hover:from-purple-200 group-hover:to-purple-300 transition-all duration-300">
                  <User className="h-8 w-8 text-purple-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-orange-500 bg-gradient-to-br from-orange-50 via-white to-orange-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Active Appointments</p>
                    <Activity className="h-3 w-3 text-orange-500" />
                  </div>
                  {loading ? (
                    <Skeleton className="h-8 w-16 mt-2" />
                  ) : metrics ? (
                    <p className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-orange-800 bg-clip-text text-transparent">
                      {metrics.activeAppointments}
                    </p>
                  ) : (
                    <p className="text-3xl font-bold text-muted-foreground">--</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Today's appointments
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 group-hover:from-orange-200 group-hover:to-orange-300 transition-all duration-300">
                  <Calendar className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* System Status and Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
          <Card className="lg:col-span-2 group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-slate-50 via-white to-slate-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-slate-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardHeader className="relative">
              <CardTitle className="flex items-center gap-2 text-xl">
                <div className="p-2 rounded-full bg-gradient-to-br from-slate-100 to-slate-200">
                  <Activity className="h-5 w-5 text-slate-600" />
                </div>
                System Health
              </CardTitle>
              <CardDescription className="text-base">Current system performance and status</CardDescription>
            </CardHeader>
            <CardContent className="relative">
              {loading ? (
                <div className="space-y-4">
                  <Skeleton className="h-20 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : metrics ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:shadow-lg transition-all duration-300">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-full transition-all duration-300 ${
                        metrics.systemHealth.status === 'HEALTHY' 
                          ? 'bg-gradient-to-br from-green-100 to-green-200 text-green-600 shadow-lg shadow-green-100' 
                          : 'bg-gradient-to-br from-red-100 to-red-200 text-red-600 shadow-lg shadow-red-100'
                      }`}>
                        <Server className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-semibold text-lg">System Status</p>
                        <p className="text-sm text-muted-foreground">
                          {metrics.systemHealth.status}
                        </p>
                      </div>
                    </div>
                    <Badge 
                      variant={metrics.systemHealth.status === 'HEALTHY' ? 'default' : 'destructive'}
                      className="text-sm px-3 py-1"
                    >
                      {metrics.systemHealth.status}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-6">
                    <div className="p-6 border-2 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100/50 hover:shadow-lg transition-all duration-300 group">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors duration-300">
                          <Database className="h-5 w-5 text-blue-600" />
                        </div>
                        <span className="text-sm font-semibold">Uptime</span>
                      </div>
                      <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                        {metrics.systemHealth.uptime}
                      </p>
                    </div>
                    <div className="p-6 border-2 rounded-xl bg-gradient-to-br from-green-50 to-green-100/50 hover:shadow-lg transition-all duration-300 group">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-full bg-green-100 group-hover:bg-green-200 transition-colors duration-300">
                          <Clock className="h-5 w-5 text-green-600" />
                        </div>
                        <span className="text-sm font-semibold">Response Time</span>
                      </div>
                      <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
                        {metrics.systemHealth.responseTime}ms
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-gray-50 to-slate-50/50">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-full bg-gray-100 text-gray-600">
                        <Server className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-semibold text-lg">System Status</p>
                        <p className="text-sm text-muted-foreground">Unknown</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-sm px-3 py-1">Unknown</Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-6">
                    <div className="p-6 border-2 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100/50">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-full bg-gray-100">
                          <Database className="h-5 w-5 text-gray-600" />
                        </div>
                        <span className="text-sm font-semibold">Uptime</span>
                      </div>
                      <p className="text-3xl font-bold text-muted-foreground">--</p>
                    </div>
                    <div className="p-6 border-2 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100/50">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-full bg-gray-100">
                          <Clock className="h-5 w-5 text-gray-600" />
                        </div>
                        <span className="text-sm font-semibold">Response Time</span>
                      </div>
                      <p className="text-3xl font-bold text-muted-foreground">--</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-red-50 via-white to-red-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardHeader className="relative">
              <CardTitle className="flex items-center gap-2 text-xl">
                <div className="p-2 rounded-full bg-gradient-to-br from-red-100 to-red-200">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                Emergency Alerts
              </CardTitle>
              <CardDescription className="text-base">Critical alerts requiring attention</CardDescription>
            </CardHeader>
            <CardContent className="relative">
              {loading ? (
                <div className="space-y-4">
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </div>
              ) : metrics ? (
                <div className="space-y-6">
                  <div className="text-center py-6">
                    <div className={`text-5xl font-bold mb-3 bg-gradient-to-r ${
                      metrics.emergencyAlerts > 0 
                        ? 'from-red-600 to-red-800 bg-clip-text text-transparent' 
                        : 'from-green-600 to-green-800 bg-clip-text text-transparent'
                    }`}>
                      {metrics.emergencyAlerts}
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">
                      Active emergency alerts
                    </p>
                    {metrics.emergencyAlerts > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-medium">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                        Requires attention
                      </div>
                    )}
                  </div>
                  
                  <Button asChild className="w-full hover:shadow-lg transition-all duration-300 hover:scale-105 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800">
                    <Link href="/admin/system" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      View All Alerts
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="text-center py-6">
                    <div className="text-5xl font-bold text-muted-foreground mb-3">
                      --
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">
                      Active emergency alerts
                    </p>
                  </div>
                  
                  <Button asChild className="w-full" disabled>
                    <Link href="/admin/system" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      View All Alerts
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-indigo-50 via-white to-indigo-50/30 overflow-hidden relative animate-in fade-in slide-in-from-bottom-8 duration-700 delay-600">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          <CardHeader className="relative">
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="p-2 rounded-full bg-gradient-to-br from-indigo-100 to-indigo-200">
                <Zap className="h-5 w-5 text-indigo-600" />
              </div>
              Quick Actions
            </CardTitle>
            <CardDescription className="text-base">Frequently used administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="relative">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Button asChild variant="outline" className="h-24 flex-col gap-3 hover:shadow-lg transition-all duration-300 hover:scale-105 border-2 hover:border-blue-300 bg-gradient-to-br from-blue-50 to-blue-100/50 hover:from-blue-100 hover:to-blue-200">
                <Link href="/admin/users" className="flex flex-col items-center gap-3">
                  <div className="p-3 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 group-hover:from-blue-200 group-hover:to-blue-300 transition-all duration-300">
                    <Users className="h-6 w-6 text-blue-600" />
                  </div>
                  <span className="font-semibold">Manage Users</span>
                </Link>
              </Button>
              
              <Button asChild variant="outline" className="h-24 flex-col gap-3 hover:shadow-lg transition-all duration-300 hover:scale-105 border-2 hover:border-green-300 bg-gradient-to-br from-green-50 to-green-100/50 hover:from-green-100 hover:to-green-200">
                <Link href="/admin/system" className="flex flex-col items-center gap-3">
                  <div className="p-3 rounded-full bg-gradient-to-br from-green-100 to-green-200 group-hover:from-green-200 group-hover:to-green-300 transition-all duration-300">
                    <Shield className="h-6 w-6 text-green-600" />
                  </div>
                  <span className="font-semibold">System Settings</span>
                </Link>
              </Button>
              
              <Button asChild variant="outline" className="h-24 flex-col gap-3 hover:shadow-lg transition-all duration-300 hover:scale-105 border-2 hover:border-purple-300 bg-gradient-to-br from-purple-50 to-purple-100/50 hover:from-purple-100 hover:to-purple-200">
                <Link href="/admin/profile" className="flex flex-col items-center gap-3">
                  <div className="p-3 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 group-hover:from-purple-200 group-hover:to-purple-300 transition-all duration-300">
                    <User className="h-6 w-6 text-purple-600" />
                  </div>
                  <span className="font-semibold">My Profile</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}


