"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  AlertTriangle, 
  Bell, 
  Shield, 
  Activity, 
  Database, 
  Server, 
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Users,
  Mail,
  Smartphone,
  Globe,
  Settings,
  RefreshCw,
  Eye,
  MoreHorizontal,
  TrendingUp,
  Zap,
  BarChart3,
  Cpu,
  HardDrive,
  Wifi,
  Monitor,
  Save,
  Download,
  Upload,
  Filter,
  Search,
  Star,
  Heart,
  AlertOctagon,
  Info
} from "lucide-react"
import { useState, useEffect } from "react"
import { apiGet, getEmergencyAlerts, getNotifications, getSystemHealth, resolveEmergencyAlert, markNotificationAsRead } from "@/lib/api"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Emergency Alert type (matching backend snake_case response)
interface EmergencyAlert {
  id: string
  patient_id: string
  patient_name: string
  alert_type: string
  message: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'EMERGENCY'
  status: 'ACTIVE' | 'NOTIFIED' | 'RESOLVED'
  created_at: string
  resolved_at?: string
  resolved_by?: string
  trigger_data?: any
  severity_level?: number
}

// Notification type (matching backend snake_case response)
interface Notification {
  id: string
  recipient_id: string
  recipient_name: string
  message: string
  title: string
  type: 'APPOINTMENT_REMINDER' | 'MEDICATION_REMINDER' | 'EMERGENCY_ALERT' | 'HEALTH_UPDATE' | 'SYSTEM_NOTIFICATION'
  urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'EMERGENCY'
  is_read: boolean
  sent_at: string
  read_at?: string
  channel: 'EMAIL' | 'SMS' | 'PUSH' | 'IN_APP'
  delivery_status?: string
  reference_id?: string
  reference_type?: string
  metadata?: any
}

// System Health type (matching backend snake_case response)
interface SystemHealth {
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL'
  uptime: string
  response_time: number
  active_users: number
  total_users: number
  database_connections: number
  memory_usage: number
  cpu_usage: number
  active_alerts: number
  unread_notifications: number
  last_health_check: string
}


export default function AdminSystemPage() {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: true,
    emergencyAlerts: true,
    systemAlerts: true
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)
        // Try to fetch real data from APIs
        const [alertsData, notificationsData, healthData] = await Promise.allSettled([
          getEmergencyAlerts(0, 50),
          getNotifications(0, 50),
          getSystemHealth()
        ])
        
        setAlerts(alertsData.status === 'fulfilled' ? alertsData.value || [] : [])
        setNotifications(notificationsData.status === 'fulfilled' ? notificationsData.value || [] : [])
        setSystemHealth(healthData.status === 'fulfilled' ? healthData.value || null : null)
      } catch (error) {
        console.error("Error loading system data:", error)
        setError(error instanceof Error ? error.message : 'Failed to load system data')
        setAlerts([])
        setNotifications([])
        setSystemHealth(null)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'EMERGENCY': return "bg-red-100 text-red-800 border-red-200"
      case 'CRITICAL': return "bg-red-100 text-red-800 border-red-200"
      case 'HIGH': return "bg-orange-100 text-orange-800 border-orange-200"
      case 'MEDIUM': return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case 'LOW': return "bg-blue-100 text-blue-800 border-blue-200"
      default: return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACTIVE': return <AlertCircle className="h-4 w-4 text-red-500" />
      case 'NOTIFIED': return <Bell className="h-4 w-4 text-orange-500" />
      case 'RESOLVED': return <CheckCircle2 className="h-4 w-4 text-green-500" />
      default: return <XCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'EMAIL': return <Mail className="h-4 w-4" />
      case 'SMS': return <Smartphone className="h-4 w-4" />
      case 'PUSH': return <Bell className="h-4 w-4" />
      case 'IN_APP': return <Globe className="h-4 w-4" />
      default: return <Bell className="h-4 w-4" />
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleResolveAlert = async (alertId: string) => {
    try {
      await resolveEmergencyAlert(alertId, "Admin")
      // Refresh the alerts list
      const updatedAlerts = await getEmergencyAlerts(0, 50)
      setAlerts(updatedAlerts)
    } catch (error) {
      console.error("Error resolving alert:", error)
      setError("Failed to resolve alert")
    }
  }

  const handleMarkNotificationAsRead = async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId)
      // Refresh the notifications list
      const updatedNotifications = await getNotifications(0, 50)
      setNotifications(updatedNotifications)
    } catch (error) {
      console.error("Error marking notification as read:", error)
      setError("Failed to mark notification as read")
    }
  }

  return (
    <AdminLayout 
      title="System Management" 
      description="Monitor system health, emergency alerts, and notifications"
    >
      <div className="space-y-6">
        {/* Error State */}
        {error && (
          <Card className="border-l-4 border-l-red-500 animate-in fade-in slide-in-from-left-4 duration-500 shadow-lg bg-gradient-to-r from-red-50 to-orange-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-red-100 animate-pulse">
                    <XCircle className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <p className="font-medium text-red-700">Failed to load system data</p>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                </div>
                <Button 
                  onClick={() => window.location.reload()} 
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

        {/* System Health Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
          <Card className={`group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 ${
            systemHealth?.status === 'HEALTHY' ? 'border-l-green-500 bg-gradient-to-br from-green-50 via-white to-green-50/30' : 
            systemHealth?.status === 'WARNING' ? 'border-l-yellow-500 bg-gradient-to-br from-yellow-50 via-white to-yellow-50/30' : 'border-l-gray-500 bg-gradient-to-br from-gray-50 via-white to-gray-50/30'
          } overflow-hidden relative`}>
            <div className={`absolute inset-0 bg-gradient-to-r ${
              systemHealth?.status === 'HEALTHY' ? 'from-green-500/5' : 
              systemHealth?.status === 'WARNING' ? 'from-yellow-500/5' : 'from-gray-500/5'
            } to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">System Status</p>
                    {systemHealth?.status === 'HEALTHY' && <Heart className="h-3 w-3 text-green-500" />}
                    {systemHealth?.status === 'WARNING' && <AlertTriangle className="h-3 w-3 text-yellow-500" />}
                  </div>
                  <p className={`text-3xl font-bold bg-gradient-to-r ${
                    systemHealth?.status === 'HEALTHY' ? 'from-green-600 to-green-800' : 
                    systemHealth?.status === 'WARNING' ? 'from-yellow-600 to-yellow-800' : 'from-gray-600 to-gray-800'
                  } bg-clip-text text-transparent`}>
                    {loading ? '--' : systemHealth?.status || 'UNKNOWN'}
                  </p>
                </div>
                <div className={`p-3 rounded-full transition-all duration-300 ${
                  systemHealth?.status === 'HEALTHY' ? 'bg-gradient-to-br from-green-100 to-green-200 group-hover:from-green-200 group-hover:to-green-300' : 
                  systemHealth?.status === 'WARNING' ? 'bg-gradient-to-br from-yellow-100 to-yellow-200 group-hover:from-yellow-200 group-hover:to-yellow-300' : 'bg-gradient-to-br from-gray-100 to-gray-200 group-hover:from-gray-200 group-hover:to-gray-300'
                }`}>
                  <Server className={`h-8 w-8 ${
                    systemHealth?.status === 'HEALTHY' ? 'text-green-600 group-hover:scale-110' : 
                    systemHealth?.status === 'WARNING' ? 'text-yellow-600 group-hover:scale-110' : 'text-gray-600 group-hover:scale-110'
                  } transition-transform duration-300`} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="group hover:shadow-xl transition-all duration-500 hover:scale-105 border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-50 via-white to-blue-50/30 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="p-6 relative">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-muted-foreground">Uptime</p>
                    <TrendingUp className="h-3 w-3 text-green-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                    {loading ? '--' : systemHealth?.uptime || '--'}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 group-hover:from-blue-200 group-hover:to-blue-300 transition-all duration-300">
                  <Activity className="h-8 w-8 text-blue-600 group-hover:scale-110 transition-transform duration-300" />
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
                    <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                    <Star className="h-3 w-3 text-purple-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
                    {loading ? '--' : systemHealth?.active_users || '--'}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 group-hover:from-purple-200 group-hover:to-purple-300 transition-all duration-300">
                  <Users className="h-8 w-8 text-purple-600 group-hover:scale-110 transition-transform duration-300" />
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
                    <p className="text-sm font-medium text-muted-foreground">Response Time</p>
                    <Zap className="h-3 w-3 text-orange-500" />
                  </div>
                  <p className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-orange-800 bg-clip-text text-transparent">
                    {loading ? '--' : systemHealth?.response_time ? `${systemHealth.response_time}ms` : '--'}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 group-hover:from-orange-200 group-hover:to-orange-300 transition-all duration-300">
                  <Clock className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="alerts" className="w-full animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <TabsList className="grid w-full grid-cols-3 bg-gradient-to-r from-slate-100 to-slate-200/50 p-1 rounded-xl shadow-lg">
            <TabsTrigger 
              value="alerts" 
              className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-500 data-[state=active]:to-red-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105 rounded-lg"
            >
              <AlertTriangle className="h-4 w-4" />
              Emergency Alerts
            </TabsTrigger>
            <TabsTrigger 
              value="notifications" 
              className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105 rounded-lg"
            >
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300 hover:scale-105 rounded-lg"
            >
              <Settings className="h-4 w-4" />
              System Settings
            </TabsTrigger>
          </TabsList>

          {/* Emergency Alerts Tab */}
          <TabsContent value="alerts" className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-red-50 via-white to-red-50/30 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="relative">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-full bg-gradient-to-br from-red-100 to-red-200">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>
                  Emergency Alerts
                </CardTitle>
                <CardDescription className="text-base">
                  Monitor and manage emergency alerts from patients
                </CardDescription>
              </CardHeader>
              <CardContent className="relative">
                {loading ? (
                  <div className="space-y-6">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center space-x-4 p-6 border-2 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100/50">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-3 flex-1">
                          <Skeleton className="h-4 w-1/4" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                        <Skeleton className="h-8 w-24" />
                      </div>
                    ))}
                  </div>
                ) : alerts.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="p-6 rounded-full bg-gradient-to-br from-red-100 to-red-200 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                      <AlertTriangle className="h-12 w-12 text-red-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-600 mb-3">No emergency alerts</h3>
                    <p className="text-slate-500 mb-6 max-w-md mx-auto">
                      There are currently no active emergency alerts in the system.
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                      <CheckCircle2 className="h-4 w-4" />
                      System is running smoothly
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {alerts.map((alert, index) => (
                      <div 
                        key={alert.id} 
                        className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:from-red-50/30 hover:to-orange-50/30 transition-all duration-300 group"
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className={`p-3 rounded-full transition-all duration-300 ${
                              alert.status === 'ACTIVE' ? 'bg-red-100 text-red-600 group-hover:bg-red-200' :
                              alert.status === 'NOTIFIED' ? 'bg-orange-100 text-orange-600 group-hover:bg-orange-200' :
                              'bg-green-100 text-green-600 group-hover:bg-green-200'
                            }`}>
                              {getStatusIcon(alert.status)}
                            </div>
                            {alert.status === 'ACTIVE' && (
                              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                            )}
                          </div>
                          <div className="space-y-1">
                            <div className="font-semibold text-slate-800 group-hover:text-red-700 transition-colors duration-300">
                              {alert.patient_name}
                            </div>
                            <div className="text-sm text-slate-500">{alert.alert_type}</div>
                            <div className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(alert.created_at)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge className={`${getSeverityColor(alert.severity)} font-medium px-3 py-1`}>
                            {alert.severity}
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-10 w-10 p-0 hover:bg-slate-100 hover:shadow-md transition-all duration-300 rounded-full"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel className="font-semibold">Actions</DropdownMenuLabel>
                              <DropdownMenuItem className="gap-2 hover:bg-blue-50">
                                <Eye className="h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              {alert.status === 'ACTIVE' && (
                                <DropdownMenuItem 
                                  className="gap-2 hover:bg-green-50"
                                  onClick={() => handleResolveAlert(alert.id)}
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                  Mark as Resolved
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="gap-2 hover:bg-purple-50">
                                <Bell className="h-4 w-4" />
                                Send Notification
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-blue-50 via-white to-blue-50/30 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="relative">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-full bg-gradient-to-br from-blue-100 to-blue-200">
                    <Bell className="h-5 w-5 text-blue-600" />
                  </div>
                  System Notifications
                </CardTitle>
                <CardDescription className="text-base">
                  Monitor notification delivery and status
                </CardDescription>
              </CardHeader>
              <CardContent className="relative">
                {loading ? (
                  <div className="space-y-6">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center space-x-4 p-6 border-2 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100/50">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-3 flex-1">
                          <Skeleton className="h-4 w-1/4" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                        <Skeleton className="h-8 w-20" />
                      </div>
                    ))}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="p-6 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                      <Bell className="h-12 w-12 text-blue-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-600 mb-3">No notifications</h3>
                    <p className="text-slate-500 mb-6 max-w-md mx-auto">
                      There are currently no notifications in the system.
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      <Info className="h-4 w-4" />
                      All systems are quiet
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {notifications.map((notification, index) => (
                      <div 
                        key={notification.id} 
                        className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:from-blue-50/30 hover:to-indigo-50/30 transition-all duration-300 group cursor-pointer"
                        style={{ animationDelay: `${index * 100}ms` }}
                        onClick={() => !notification.is_read && handleMarkNotificationAsRead(notification.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className={`p-3 rounded-full transition-all duration-300 ${
                              notification.is_read 
                                ? 'bg-green-100 text-green-600 group-hover:bg-green-200' 
                                : 'bg-blue-100 text-blue-600 group-hover:bg-blue-200'
                            }`}>
                              {getChannelIcon(notification.channel)}
                            </div>
                            {!notification.is_read && (
                              <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                            )}
                          </div>
                          <div className="space-y-1">
                            <div className="font-semibold text-slate-800 group-hover:text-blue-700 transition-colors duration-300">
                              {notification.recipient_name}
                            </div>
                            <div className="text-sm text-slate-500">{notification.message}</div>
                            <div className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(notification.sent_at)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge 
                            variant={notification.is_read ? "secondary" : "default"}
                            className={`font-medium px-3 py-1 ${
                              notification.is_read 
                                ? 'bg-green-100 text-green-700 border-green-200' 
                                : 'bg-blue-100 text-blue-700 border-blue-200'
                            }`}
                          >
                            {notification.is_read ? "Read" : "Unread"}
                          </Badge>
                          <Badge className={`${getSeverityColor(notification.urgency)} font-medium px-3 py-1`}>
                            {notification.urgency}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* System Settings Tab */}
          <TabsContent value="settings" className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            <Card className="group hover:shadow-xl transition-all duration-500 bg-gradient-to-br from-purple-50 via-white to-purple-50/30 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="relative">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <div className="p-2 rounded-full bg-gradient-to-br from-purple-100 to-purple-200">
                    <Settings className="h-5 w-5 text-purple-600" />
                  </div>
                  System Settings
                </CardTitle>
                <CardDescription className="text-base">
                  Configure system-wide settings and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8 relative">
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-gradient-to-br from-blue-100 to-blue-200">
                      <Bell className="h-5 w-5 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-800">Notification Settings</h3>
                  </div>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-gradient-to-br from-blue-100 to-blue-200">
                          <Mail className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <Label htmlFor="email-notifications" className="text-base font-semibold text-slate-800">Email Notifications</Label>
                          <p className="text-sm text-slate-500">Send system notifications via email</p>
                        </div>
                      </div>
                      <Switch 
                        id="email-notifications"
                        checked={notificationSettings.emailNotifications}
                        onCheckedChange={(checked) => 
                          setNotificationSettings(prev => ({ ...prev, emailNotifications: checked }))
                        }
                        className="data-[state=checked]:bg-blue-600"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-gradient-to-br from-green-100 to-green-200">
                          <Smartphone className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <Label htmlFor="sms-notifications" className="text-base font-semibold text-slate-800">SMS Notifications</Label>
                          <p className="text-sm text-slate-500">Send critical alerts via SMS</p>
                        </div>
                      </div>
                      <Switch 
                        id="sms-notifications"
                        checked={notificationSettings.smsNotifications}
                        onCheckedChange={(checked) => 
                          setNotificationSettings(prev => ({ ...prev, smsNotifications: checked }))
                        }
                        className="data-[state=checked]:bg-green-600"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-gradient-to-br from-purple-100 to-purple-200">
                          <Bell className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <Label htmlFor="push-notifications" className="text-base font-semibold text-slate-800">Push Notifications</Label>
                          <p className="text-sm text-slate-500">Send push notifications to mobile apps</p>
                        </div>
                      </div>
                      <Switch 
                        id="push-notifications"
                        checked={notificationSettings.pushNotifications}
                        onCheckedChange={(checked) => 
                          setNotificationSettings(prev => ({ ...prev, pushNotifications: checked }))
                        }
                        className="data-[state=checked]:bg-purple-600"
                      />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-gradient-to-br from-slate-100 to-slate-200">
                      <Settings className="h-5 w-5 text-slate-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-800">System Configuration</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3 p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-blue-600" />
                        <Label htmlFor="system-language" className="text-base font-semibold text-slate-800">System Language</Label>
                      </div>
                      <Select defaultValue="en">
                        <SelectTrigger id="system-language" className="h-12 border-2 focus:border-blue-300 transition-all duration-300">
                          <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en">English</SelectItem>
                          <SelectItem value="bn">Bengali</SelectItem>
                          <SelectItem value="hi">Hindi</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-3 p-6 border-2 rounded-xl bg-gradient-to-r from-white to-slate-50/50 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-green-600" />
                        <Label htmlFor="timezone" className="text-base font-semibold text-slate-800">System Timezone</Label>
                      </div>
                      <Select defaultValue="asia_dhaka">
                        <SelectTrigger id="timezone" className="h-12 border-2 focus:border-green-300 transition-all duration-300">
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asia_dhaka">Asia/Dhaka (GMT+6)</SelectItem>
                          <SelectItem value="asia_kolkata">Asia/Kolkata (GMT+5:30)</SelectItem>
                          <SelectItem value="utc">UTC</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-4 pt-4">
                  <Button className="gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 hover:shadow-lg transition-all duration-300 hover:scale-105">
                    <RefreshCw className="h-5 w-5" />
                    Refresh System
                  </Button>
                  <Button variant="outline" className="gap-2 border-2 hover:shadow-lg transition-all duration-300 hover:scale-105">
                    <Save className="h-5 w-5" />
                    Save Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  )
}
