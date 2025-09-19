"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { listHealthPlans, listActiveHealthPlans, type HealthPlan } from "@/lib/api"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { motion, AnimatePresence } from "framer-motion"
import { PatientMonitoringTab } from "./patient-monitoring-tab"
import { PatientDietaryTab } from "./patient-dietary-tab"
import { PatientExerciseTab } from "./patient-exercise-tab"

function isRecord(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null
}



export function PatientHealthPlans() {
  const { state } = useAuth()
  const patientId = state.user?.id
  const [plans, setPlans] = useState<HealthPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeOnly, setActiveOnly] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!patientId) return
      setLoading(true)
      setError(null)
      try {
        const data = activeOnly ? await listActiveHealthPlans(patientId) : await listHealthPlans(patientId)
        if (!cancelled) setPlans(data)
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load health plans")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [patientId, activeOnly])

  const latestPlan = useMemo(() => {
    if (plans.length === 0) return null
    return [...plans].sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime())[0]
  }, [plans])


  if (!patientId) {
    return (
      <Alert>
        <AlertTitle>Not signed in</AlertTitle>
        <AlertDescription>Please sign in as a patient to view health plans.</AlertDescription>
      </Alert>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Failed to load</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (plans.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="bg-gradient-to-b from-emerald-50 to-white border-gray-100 shadow-lg shadow-emerald-100/20">
          <CardContent className="py-16 text-center text-gray-600">
            <motion.div
              initial={{ y: 10 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-lg font-medium"
            >
              No health plans available yet.
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  return (
    <motion.div 
      className="space-y-6" 
      initial={{ opacity: 0, y: 8 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <motion.div
        whileHover={{ scale: 1.01 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        <Card className="border-gray-100 bg-gradient-to-r from-emerald-100/40 via-white to-emerald-100/40 shadow-md shadow-emerald-100/30 backdrop-blur-sm">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm">
                {activeOnly ? "Active plans" : "All plans"}
              </Badge>
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-2 ml-auto">
                <Label htmlFor="activeOnly" className="text-sm text-gray-600">Show only active</Label>
                <Switch id="activeOnly" checked={activeOnly} onCheckedChange={setActiveOnly} className="data-[state=checked]:bg-emerald-600 transition-colors" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {latestPlan && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.6, ease: "easeOut" }}
          whileHover={{ y: -5 }}
          className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-200/20 to-blue-200/20 rounded-lg blur-xl opacity-50 -z-10 animate-pulse"></div>
          <Card className="border-gray-100 bg-white/95 shadow-lg shadow-emerald-100/50 backdrop-blur-md overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-400 animate-gradient-x"></div>
            <CardHeader className="pb-2 bg-gradient-to-r from-white to-emerald-50/60 rounded-t-md">
            <CardTitle className="text-lg text-gray-800">
              Latest Plan: {latestPlan.plan_name}
              {latestPlan.is_active ? (
                <Badge className="ml-2 bg-emerald-600 shadow-sm animate-pulse">Active</Badge>
              ) : (
                <Badge variant="outline" className="ml-2">Inactive</Badge>
              )}
            </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs defaultValue="monitoring" className="w-full">
                <TabsList className="bg-gray-50/80 backdrop-blur-sm rounded-full p-1 shadow-inner">
                  <TabsTrigger value="monitoring" className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-emerald-600 rounded-full transition-all duration-300 px-5">Monitoring</TabsTrigger>
                  <TabsTrigger value="dietary" className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-emerald-600 rounded-full transition-all duration-300 px-5">Dietary</TabsTrigger>
                  <TabsTrigger value="exercise" className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-emerald-600 rounded-full transition-all duration-300 px-5">Exercise</TabsTrigger>
                </TabsList>
              <TabsContent value="monitoring" className="mt-4">
                <PatientMonitoringTab monitoringSchedule={latestPlan.monitoring_schedule} />
              </TabsContent>
              <TabsContent value="dietary" className="mt-4">
                <PatientDietaryTab dietaryPlan={latestPlan.dietary_plan} />
              </TabsContent>
              <TabsContent value="exercise" className="mt-4">
                <PatientExerciseTab exercisePlan={latestPlan.exercise_plan} />
              </TabsContent>
            </Tabs>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-xs text-gray-500"
              >
                Updated: {latestPlan.updated_at ? new Date(latestPlan.updated_at).toLocaleString() : "—"} · Created: {latestPlan.created_at ? new Date(latestPlan.created_at).toLocaleString() : "—"}
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3 }}
      >
      <Card className="border-gray-100 bg-gradient-to-b from-gray-50 to-white shadow-md hover:shadow-lg transition-all duration-500">
        <CardHeader className="py-4">
          <CardTitle className="text-base font-semibold text-gray-800">All Plans</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ScrollArea className="max-h-[600px] pr-4">
            <Accordion type="single" collapsible className="w-full space-y-4">
              {plans.map((p) => (
              <AccordionItem key={p.id} value={p.id} className="border border-gray-200 rounded-lg p-2 hover:border-emerald-200 transition-colors">
                <AccordionTrigger className="hover:bg-emerald-50/70 transition-all duration-300 rounded-md px-4 py-3 group">
                  <div className="flex items-center gap-2 group-hover:translate-x-1 transition-transform duration-300">
                    <span className="font-medium text-gray-800">{p.plan_name}</span>
                    {p.is_active ? (
                      <Badge className="ml-2 bg-emerald-600">Active</Badge>
                    ) : (
                      <Badge variant="outline" className="ml-2">Inactive</Badge>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
                    <Card className="border-gray-100 hover:shadow-sm transition-shadow p-2">
                      <CardHeader className="py-3"><CardTitle className="text-sm">Monitoring</CardTitle></CardHeader>
                      <CardContent className="pt-0">
                        {isRecord(p.monitoring_schedule) && Array.isArray((p.monitoring_schedule as any).parameters) ? (
                          <ScrollArea className="max-h-[260px] pr-4">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Metric</TableHead>
                                  <TableHead>Unit</TableHead>
                                  <TableHead>Freq</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {((p.monitoring_schedule as any).parameters as any[]).map((pm: any, i: number) => (
                                  <TableRow key={i}>
                                    <TableCell className="font-medium">{pm.metric_name || "—"}</TableCell>
                                    <TableCell>{pm.unit || "—"}</TableCell>
                                    <TableCell>{pm.frequency || "—"}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
                        ) : (
                          <div className="text-sm text-gray-500">—</div>
                        )}
                      </CardContent>
                    </Card>
                    <Card className="border-gray-100 hover:shadow-sm transition-shadow p-2">
                      <CardHeader className="py-3"><CardTitle className="text-sm">Dietary</CardTitle></CardHeader>
                      <CardContent className="pt-0">
                        <ScrollArea className="max-h-[200px] w-full pr-4">
                          <div className="space-y-3">
                            {Array.isArray((p.dietary_plan as any)?.plan_goals) && (p.dietary_plan as any).plan_goals.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {(p.dietary_plan as any).plan_goals.map((g: string, i: number) => (
                                  <Badge key={i} variant="secondary" className="bg-sky-50 text-sky-700 border-sky-200">{g}</Badge>
                                ))}
                              </div>
                            )}
                            {Array.isArray((p.dietary_plan as any)?.nutritional_targets) && (p.dietary_plan as any).nutritional_targets.length > 0 && (
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Nutrient</TableHead>
                                    <TableHead>Target</TableHead>
                                    <TableHead>Unit</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {(p.dietary_plan as any).nutritional_targets.map((t: any, i: number) => (
                                    <TableRow key={i}>
                                      <TableCell className="font-medium">{t.nutrient || "—"}</TableCell>
                                      <TableCell>{t.target_value ?? "—"}</TableCell>
                                      <TableCell>{t.unit || "—"}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            )}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                    <Card className="border-gray-100 hover:shadow-sm transition-shadow p-2">
                      <CardHeader className="py-3"><CardTitle className="text-sm">Exercise</CardTitle></CardHeader>
                      <CardContent className="pt-0 space-y-3">
                        {/* Show both plan_goals and goals if available */}
                        {(Array.isArray((p.exercise_plan as any)?.plan_goals) && (p.exercise_plan as any).plan_goals.length > 0) || 
                         (Array.isArray((p.exercise_plan as any)?.goals) && (p.exercise_plan as any).goals.length > 0) ? (
                          <div className="space-y-2">
                            {Array.isArray((p.exercise_plan as any)?.plan_goals) && (p.exercise_plan as any).plan_goals.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {(p.exercise_plan as any).plan_goals.slice(0, 3).map((g: string, i: number) => (
                                  <Badge key={i} variant="secondary" className="bg-violet-50 text-violet-700 border-violet-200 text-xs">
                                    {g}
                                  </Badge>
                                ))}
                                {(p.exercise_plan as any).plan_goals.length > 3 && (
                                  <Badge variant="outline" className="text-xs">+{(p.exercise_plan as any).plan_goals.length - 3} more</Badge>
                                )}
                              </div>
                            )}
                            {Array.isArray((p.exercise_plan as any)?.goals) && (p.exercise_plan as any).goals.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {(p.exercise_plan as any).goals.slice(0, 3).map((g: string, i: number) => (
                                  <Badge key={`goals-${i}`} variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 text-xs">
                                    {g}
                                  </Badge>
                                ))}
                                {(p.exercise_plan as any).goals.length > 3 && (
                                  <Badge variant="outline" className="text-xs">+{(p.exercise_plan as any).goals.length - 3} more</Badge>
                                )}
                              </div>
                            )}
                          </div>
                        ) : null}
                        
                        {Array.isArray((p.exercise_plan as any)?.weekly_schedule) && (p.exercise_plan as any).weekly_schedule.length > 0 ? (
                          <ScrollArea className="max-h-[200px] pr-4">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Days</TableHead>
                                  <TableHead>Focus</TableHead>
                                  <TableHead>Activities</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {(p.exercise_plan as any).weekly_schedule.map((w: any, i: number) => (
                                  <TableRow key={i}>
                                    <TableCell className="font-medium">{w.no_of_day_in_week || "—"}</TableCell>
                                    <TableCell>{w.focus || "—"}</TableCell>
                                    <TableCell>
                                      {Array.isArray(w.activities) && w.activities.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                          {w.activities.map((a: any, ai: number) => (
                                            <Badge key={ai} variant="outline" className="bg-gray-50 border-gray-200 text-gray-700">
                                              {a.name || "—"}{a.type ? ` • ${a.type}` : ""}{a.intensity ? ` • ${a.intensity}` : ""}
                                            </Badge>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-gray-500">—</span>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
                        ) : (
                          <div className="text-sm text-gray-500">—</div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                  <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-xs text-gray-500 mt-3">
                    Updated: {p.updated_at ? new Date(p.updated_at).toLocaleString() : "—"} · Created: {p.created_at ? new Date(p.created_at).toLocaleString() : "—"}
                  </motion.div>
                </AccordionContent>
              </AccordionItem>
              ))}
            </Accordion>
          </ScrollArea>
        </CardContent>
      </Card>
      </motion.div>
    </motion.div>
  )
}

export default PatientHealthPlans


