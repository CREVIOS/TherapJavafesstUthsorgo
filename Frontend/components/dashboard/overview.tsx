"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Brain, Pill, AlertTriangle, TrendingUp, Calendar, Users, Plus, ArrowRight } from "lucide-react"
import { useMedical } from "@/contexts/medical-context"
import { useAuth } from "@/contexts/auth-context"
import { useEffect, useState } from "react"
import { apiGet } from "@/lib/api"
import Link from "next/link"
import { cn } from "@/lib/utils"

export function DashboardOverview() {
  const { state } = useMedical()
  const { state: auth } = useAuth()
  const [activeMedsCount, setActiveMedsCount] = useState<number | null>(null)
  const [recentDiagnostics, setRecentDiagnostics] = useState<any[]>([])
  const [alertsCount, setAlertsCount] = useState<number | null>(null)
  const [upcomingForProvider, setUpcomingForProvider] = useState<any[]>([])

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
      
      const diags = await safeFetch<any[]>(
        auth.user?.id ? `/provider-dashboard/${auth.user.id}/diagnostics/recent` : "", 
        []
      );
      
      const crit = await safeFetch<number>(
        `/provider-dashboard/stats/alerts/critical`, 
        state.alerts.filter((alert) => alert.severity === "error").length
      );
      
      const appts = await safeFetch<any[]>(
        auth.user?.id ? `/appointments/provider/${auth.user.id}/upcoming` : "", 
        []
      );
      
      setActiveMedsCount(medsCount);
      setRecentDiagnostics(diags);
      setAlertsCount(crit);
      setUpcomingForProvider(appts);
    };
    
    load();
  }, [auth.user?.id, state.medications, state.alerts])

  const activeMedications = activeMedsCount ?? state.medications.filter((med) => med.status === "active").length
  const criticalAlerts = alertsCount ?? state.alerts.filter((alert) => alert.severity === "error").length
  const warningAlerts = 0

  return (
    <div className="space-y-6">
      {/* Header with Gradient */}
      <div className="relative rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-6 mb-10 overflow-hidden shadow-lg">
        <div className="absolute inset-0 bg-white/40 backdrop-blur-md" />
        <div className="absolute right-0 bottom-0 w-80 h-80 bg-gradient-to-bl from-blue-100/40 to-indigo-200/40 rounded-full -mr-20 -mb-20 blur-3xl" />
        <div className="absolute left-0 top-0 w-40 h-40 bg-gradient-to-tr from-purple-100/20 to-indigo-200/20 rounded-full -ml-10 -mt-10 blur-2xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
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
            <Button asChild className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-300 w-full sm:w-auto">
              <Link href="/doctor/diagnostics" className="flex items-center px-1 py-0.5">
                <span className="p-1 bg-blue-500/20 rounded-full mr-2 backdrop-blur-md">
                  <Brain className="w-4 h-4" />
                </span>
                New Diagnosis
              </Link>
            </Button>
            <Button variant="outline" asChild className="border-blue-200 text-blue-700 hover:text-blue-800 hover:bg-blue-50 shadow-sm hover:shadow-md transition-all duration-300 w-full sm:w-auto">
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="overflow-hidden group border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-80"></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium group-hover:text-blue-700 transition-colors duration-200">Active Patients</CardTitle>
            <div className="p-2.5 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-all duration-300 shadow-sm group-hover:shadow">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center group-hover:scale-105 origin-left transition-transform duration-300">247</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-2">
              <span className="inline-flex items-center text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md text-xs font-medium shadow-sm">+12%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden group border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-indigo-500 to-indigo-600 opacity-80"></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium group-hover:text-indigo-700 transition-colors duration-200">Active Medications</CardTitle>
            <div className="p-2.5 rounded-full bg-indigo-50 group-hover:bg-indigo-100 transition-all duration-300 shadow-sm group-hover:shadow">
              <Pill className="h-4 w-4 text-indigo-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center group-hover:scale-105 origin-left transition-transform duration-300">{activeMedications}</div>
            <p className="text-xs text-muted-foreground mt-2">Across all patients</p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden group border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-violet-500 to-violet-600 opacity-80"></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium group-hover:text-violet-700 transition-colors duration-200">AI Diagnostics</CardTitle>
            <div className="p-2.5 rounded-full bg-violet-50 group-hover:bg-violet-100 transition-all duration-300 shadow-sm group-hover:shadow">
              <Brain className="h-4 w-4 text-violet-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center group-hover:scale-105 origin-left transition-transform duration-300">156</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-2">
              <span className="inline-flex items-center text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md text-xs font-medium shadow-sm">+8%</span> this week
            </p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden group border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-amber-500 to-amber-600 opacity-80"></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
            <CardTitle className="text-sm font-medium group-hover:text-amber-700 transition-colors duration-200">Alerts</CardTitle>
            <div className="p-2.5 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-all duration-300 shadow-sm group-hover:shadow">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800 flex items-center group-hover:scale-105 origin-left transition-transform duration-300">{criticalAlerts + warningAlerts}</div>
            <p className="text-xs text-muted-foreground mt-2">
              <span className="font-medium text-red-500">{criticalAlerts}</span> critical, <span className="font-medium text-amber-500">{warningAlerts}</span> warnings
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Diagnostics */}
        <Card className="lg:col-span-2 border border-slate-200 shadow-lg overflow-hidden group hover:border-slate-300 transition-all duration-300">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-600 to-violet-600 opacity-90"></div>
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100/80">
            <CardTitle className="flex items-center gap-2.5 text-slate-800">
              <div className="p-2 rounded-md bg-violet-100 text-violet-700 shadow-sm group-hover:shadow group-hover:bg-violet-200 transition-all duration-300">
                <Brain className="w-5 h-5" />
              </div>
              Recent AI Diagnostics
            </CardTitle>
            <CardDescription>Latest diagnostic assessments and their outcomes</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              {(recentDiagnostics.length ? recentDiagnostics.map((d:any)=>({
                patient: d.patient?.name || "Patient",
                condition: d.ai_diagnosis?.top_condition || d.aiDiagnosis?.top_condition || "Assessment",
                confidence: Math.round((d.confidence_score || d.confidenceScore || 0.9) * 100),
                urgency: (d.urgency_level || d.urgencyLevel || "LOW").toString().toLowerCase(),
                time: new Date(d.assessment_date || d.assessmentDate).toLocaleString(),
              })) : [ 
                {
                  patient: "John Smith",
                  condition: "Hypertension Assessment",
                  confidence: 92,
                  urgency: "medium",
                  time: "2 hours ago",
                },
                {
                  patient: "Maria Garcia",
                  condition: "Diabetes Screening",
                  confidence: 87,
                  urgency: "low",
                  time: "4 hours ago",
                },
                {
                  patient: "Robert Johnson",
                  condition: "Cardiac Risk Assessment",
                  confidence: 94,
                  urgency: "high",
                  time: "6 hours ago",
                },
              ]).map((diagnostic, index) => (
                <div key={index} className="flex items-center justify-between p-5 border border-slate-200 hover:border-slate-300 rounded-xl bg-white hover:bg-slate-50 transition-all duration-300 group/item shadow-sm hover:shadow-md">
                  <div className="flex-1">
                    <div className="flex items-center gap-2.5">
                      <h4 className="font-medium text-slate-800 group-hover/item:text-blue-700 transition-colors duration-200">{diagnostic.patient}</h4>
                      <Badge
                        variant={
                          diagnostic.urgency === "high"
                            ? "destructive"
                            : diagnostic.urgency === "medium"
                              ? "default"
                              : "secondary"
                        }
                        className={`${diagnostic.urgency === "high" ? "animate-pulse shadow-sm" : "shadow-sm"}`}
                      >
                        {diagnostic.urgency}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{diagnostic.condition}</p>
                    <div className="flex items-center gap-3 mt-3">
                      <Progress 
                        value={diagnostic.confidence} 
                        className={`w-24 h-2 ${
                          diagnostic.confidence > 90 
                            ? "bg-emerald-100" 
                            : diagnostic.confidence > 80 
                              ? "bg-blue-100" 
                              : "bg-amber-100"
                        } shadow-sm`} 
                      />
                      <span className="text-xs text-muted-foreground">{diagnostic.confidence}% confidence</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground mb-2">{diagnostic.time}</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="opacity-0 group-hover/item:opacity-100 transition-all duration-300 text-blue-600 hover:text-blue-800 hover:bg-blue-50 border-blue-100"
                    >
                      <span className="text-xs mr-1">Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <Button 
                variant="outline" 
                className="w-full bg-transparent border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-blue-700 hover:text-blue-800 transition-all duration-300 shadow-sm hover:shadow" 
                asChild
              >
                <Link href="/doctor/diagnostics" className="flex items-center justify-center gap-1 py-5">
                  View All Diagnostics
                  <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform duration-300" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Alerts & Notifications */}
        <Card className="border border-slate-200 shadow-lg overflow-hidden group hover:border-slate-300 transition-all duration-300">
          <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-amber-500 to-red-500 opacity-90"></div>
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100/80">
            <CardTitle className="flex items-center gap-2.5 text-slate-800">
              <div className="p-2 rounded-md bg-amber-100 text-amber-700 shadow-sm group-hover:shadow group-hover:bg-amber-200 transition-all duration-300">
                <AlertTriangle className="w-5 h-5" />
              </div>
              Active Alerts
            </CardTitle>
            <CardDescription>Critical notifications requiring attention</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              {state.alerts.slice(0, 4).map((alert) => (
                <div key={alert.id} className="flex items-start gap-3 p-4 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition-all duration-300 rounded-xl group/item shadow-sm hover:shadow-md">
                  <div
                    className={`h-3.5 w-3.5 rounded-full mt-1.5 ${
                      alert.severity === "error"
                        ? "bg-red-500 animate-pulse shadow"
                        : alert.severity === "warning"
                          ? "bg-amber-500 shadow"
                          : "bg-blue-500 shadow"
                    }`}
                  />
                  <div className="flex-1">
                    <h5 className="font-medium text-sm text-slate-800 group-hover/item:text-amber-700 transition-colors duration-200">{alert.title}</h5>
                    <p className="text-xs text-muted-foreground mt-1.5">{alert.message}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <Button 
                variant="outline" 
                className="w-full bg-transparent border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-amber-700 hover:text-amber-800 transition-all duration-300 shadow-sm hover:shadow py-5"
              >
                <span className="flex items-center justify-center gap-1">
                  View All Alerts
                  <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform duration-300" />
                </span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      {/* <Card className="border border-slate-200 shadow-lg overflow-hidden group hover:border-slate-300 transition-all duration-300">
        <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-slate-400 to-slate-500 opacity-90"></div>
        <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100/80">
          <CardTitle className="flex items-center gap-2.5 text-slate-800">
            Quick Actions
          </CardTitle>
          <CardDescription>Frequently used tools and shortcuts</CardDescription>
        </CardHeader>
        <CardContent className="pt-6 pb-8">
          <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-5">
            <Link href="/doctor/diagnostics" className="group flex flex-col items-center justify-center gap-4 p-5 rounded-xl border border-slate-200 hover:border-violet-300 bg-white hover:bg-violet-50 transition-all duration-300 h-28 sm:h-32 shadow-sm hover:shadow-md">
              <div className="p-3 rounded-full bg-violet-100 group-hover:bg-violet-200 transition-all duration-300 shadow-sm group-hover:shadow">
                <Brain className="w-6 h-6 text-violet-600" />
              </div>
              <span className="font-medium text-slate-700 group-hover:text-violet-700 transition-colors duration-300">New Diagnosis</span>
            </Link>
            <Link href="/doctor/appointments" className="group flex flex-col items-center justify-center gap-4 p-5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white hover:bg-indigo-50 transition-all duration-300 h-28 sm:h-32 shadow-sm hover:shadow-md">
              <div className="p-3 rounded-full bg-indigo-100 group-hover:bg-indigo-200 transition-all duration-300 shadow-sm group-hover:shadow">
                <Calendar className="w-6 h-6 text-indigo-600" />
              </div>
              <span className="font-medium text-slate-700 group-hover:text-indigo-700 transition-colors duration-300">Appointments</span>
            </Link>
            <Link href="/doctor/patients" className="group flex flex-col items-center justify-center gap-4 p-5 rounded-xl border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50 transition-all duration-300 h-28 sm:h-32 shadow-sm hover:shadow-md">
              <div className="p-3 rounded-full bg-blue-100 group-hover:bg-blue-200 transition-all duration-300 shadow-sm group-hover:shadow">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <span className="font-medium text-slate-700 group-hover:text-blue-700 transition-colors duration-300">Patients</span>
            </Link>
            <Link href="/doctor/reports" className="group flex flex-col items-center justify-center gap-4 p-5 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50 transition-all duration-300 h-28 sm:h-32 shadow-sm hover:shadow-md">
              <div className="p-3 rounded-full bg-emerald-100 group-hover:bg-emerald-200 transition-all duration-300 shadow-sm group-hover:shadow">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
              <span className="font-medium text-slate-700 group-hover:text-emerald-700 transition-colors duration-300">Reports</span>
            </Link>
          </div>
        </CardContent>
      </Card> */}
    </div>
  )
}