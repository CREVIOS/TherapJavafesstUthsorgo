"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Target, Activity, Salad, HeartPulse, Pencil } from "lucide-react"
import HealthPlanModal from "@/components/patient/health-plan-modal"
import { listHealthPlans, type HealthPlan } from "@/lib/api"

interface TreatmentPlanBuilderProps {
  language: "en" | "bn"
}

export function TreatmentPlanBuilder({ language }: TreatmentPlanBuilderProps) {
  const params = useSearchParams()
  const patientId = params.get("patientId") || ""

  const [planModalOpen, setPlanModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activePlan, setActivePlan] = useState<HealthPlan | null>(null)
  const [tab, setTab] = useState("monitoring")

  const monitoring = useMemo(() => (activePlan?.monitoring_schedule as any) || { parameters: [] }, [activePlan])
  const dietary = useMemo(() => (activePlan?.dietary_plan as any) || { plan_goals: [], general_guidelines: { maintain: [], avoid: [] }, nutritional_targets: [] }, [activePlan])
  const exercise = useMemo(() => (activePlan?.exercise_plan as any) || { plan_goals: [], general_guidelines: { warm_up: "", cool_down: "", avoid: [] }, weekly_schedule: [] }, [activePlan])

  const load = async () => {
    if (!patientId) return
    setLoading(true)
    try {
      const plans = await listHealthPlans(patientId, true)
      setActivePlan(plans && plans.length ? plans[0] : null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [patientId])

  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-600" />
            {language === "bn" ? "ট্রিটমেন্ট প্ল্যান" : "Treatment Plan"}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPlanModalOpen(true)}>
              <Pencil className="w-4 h-4 mr-1" /> {activePlan ? (language === "bn" ? "পরিবর্তন" : "Edit Plan") : (language === "bn" ? "প্ল্যান তৈরি" : "Create Plan")}
            </Button>
          </div>
        </div>
        {activePlan && (
          <div className="text-sm text-gray-600 mt-1">
            <span className="font-medium">{activePlan.plan_name}</span>
            <span className="mx-2">•</span>
            <Badge variant={activePlan.is_active ? "secondary" : "outline"}>{activePlan.is_active ? (language === "bn" ? "সক্রিয়" : "Active") : (language === "bn" ? "নিষ্ক্রিয়" : "Inactive")}</Badge>
          </div>
        )}
      </CardHeader>
      <CardContent>
        {!patientId ? (
          <div className="text-sm text-gray-500">{language === "bn" ? "রোগীর আইডি পাওয়া যায়নি।" : "No patient selected."}</div>
        ) : loading ? (
          <div className="text-sm text-gray-500">{language === "bn" ? "লোড হচ্ছে..." : "Loading plan..."}</div>
        ) : !activePlan ? (
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="text-sm text-gray-600">{language === "bn" ? "কোনো সক্রিয় প্ল্যান নেই। একটি নতুন প্ল্যান তৈরি করুন।" : "No active plan. Create a new plan."}</div>
            <Button size="sm" onClick={() => setPlanModalOpen(true)}>{language === "bn" ? "প্ল্যান তৈরি" : "Create Plan"}</Button>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={setTab} className="space-y-4">
            <TabsList>
              <TabsTrigger value="monitoring" className="gap-1"><HeartPulse className="w-4 h-4" /> {language === "bn" ? "মনিটরিং" : "Monitoring"}</TabsTrigger>
              <TabsTrigger value="dietary" className="gap-1"><Salad className="w-4 h-4" /> {language === "bn" ? "ডায়েট" : "Dietary"}</TabsTrigger>
              <TabsTrigger value="exercise" className="gap-1"><Activity className="w-4 h-4" /> {language === "bn" ? "ব্যায়াম" : "Exercise"}</TabsTrigger>
            </TabsList>

            <TabsContent value="monitoring" className="space-y-3">
              {(monitoring.parameters || []).length === 0 ? (
                <div className="text-sm text-gray-500">{language === "bn" ? "কোনো মনিটরিং প্যারামিটার নেই।" : "No monitoring parameters."}</div>
              ) : (
                <div className="space-y-3">
                  {(monitoring.parameters || []).map((p: any, idx: number) => (
                    <div key={idx} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-sm">{p.metric_name} <span className="text-gray-500">({p.unit})</span></div>
                        <Badge variant="outline" className="text-xs">{p.frequency}</Badge>
                      </div>
                      <div className="text-xs text-gray-600 mt-1">{p.timing}</div>
                      {p.instructions && <div className="text-xs text-gray-700 mt-2"><span className="font-medium">{language === "bn" ? "নির্দেশনা:" : "Instructions:"}</span> {p.instructions}</div>}
                      {(p.target_range || []).length > 0 && (
                        <div className="mt-2">
                          <div className="text-xs font-medium text-gray-700">{language === "bn" ? "টার্গেট রেঞ্জ" : "Target Range"}</div>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {p.target_range.map((t: any, ti: number) => (
                              <span key={ti} className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-800 border border-blue-200">
                                {t.component}: {t.min != null ? `${t.min}–` : ""}{t.max != null ? t.max : ""}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {(p.critical_range?.thresholds || []).length > 0 && (
                        <div className="mt-2">
                          <div className="text-xs font-medium text-gray-700">{language === "bn" ? "ক্রিটিক্যাল থ্রেশহোল্ড" : "Critical Thresholds"}</div>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {p.critical_range.thresholds.map((t: any, ti: number) => (
                              <span key={ti} className="text-xs px-2 py-1 rounded bg-red-50 text-red-800 border border-red-200">
                                {t.component}: {t.min != null ? `≥ ${t.min}` : ""}{t.max != null ? `≤ ${t.max}` : ""}
                              </span>
                            ))}
                          </div>
                          {p.critical_range.action && (
                            <div className="text-xs text-gray-700 mt-1"><span className="font-medium">{language === "bn" ? "অ্যাকশন:" : "Action:"}</span> {p.critical_range.action}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="dietary" className="space-y-3">
              <div className="space-y-2">
                <div className="text-sm font-medium">{language === "bn" ? "প্ল্যান লক্ষ্য" : "Plan Goals"}</div>
                <div className="flex flex-wrap gap-2">
                  {(dietary.plan_goals || []).map((g: string, i: number) => (
                    <span key={i} className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">{g}</span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-medium">{language === "bn" ? "মেইন্টেইন" : "Maintain"}</div>
                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                    {(dietary.general_guidelines?.maintain || []).map((m: string, i: number) => (<li key={i}>{m}</li>))}
                  </ul>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-medium">{language === "bn" ? "এড়িয়ে চলুন" : "Avoid"}</div>
                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                    {(dietary.general_guidelines?.avoid || []).map((m: string, i: number) => (<li key={i}>{m}</li>))}
                  </ul>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">{language === "bn" ? "পুষ্টিগত টার্গেট" : "Nutritional Targets"}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {(dietary.nutritional_targets || []).map((n: any, i: number) => (
                    <div key={i} className="p-2 border rounded text-sm flex items-center justify-between">
                      <div className="font-medium">{n.nutrient}</div>
                      <div className="text-gray-700">{n.target_value} {n.unit}</div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="exercise" className="space-y-3">
              <div className="space-y-2">
                <div className="text-sm font-medium">{language === "bn" ? "প্ল্যান লক্ষ্য" : "Plan Goals"}</div>
                <div className="flex flex-wrap gap-2">
                  {(exercise.plan_goals || []).map((g: string, i: number) => (
                    <span key={i} className="text-xs px-2 py-1 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">{g}</span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-medium">{language === "bn" ? "ওয়ার্ম আপ" : "Warm Up"}</div>
                  <div className="text-sm text-gray-700">{exercise.general_guidelines?.warm_up || "-"}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-medium">{language === "bn" ? "কুল ডাউন" : "Cool Down"}</div>
                  <div className="text-sm text-gray-700">{exercise.general_guidelines?.cool_down || "-"}</div>
                </div>
              </div>
              {(exercise.general_guidelines?.avoid || []).length > 0 && (
                <div className="space-y-1">
                  <div className="text-sm font-medium">{language === "bn" ? "এড়িয়ে চলুন" : "Avoid"}</div>
                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                    {exercise.general_guidelines.avoid.map((m: string, i: number) => (<li key={i}>{m}</li>))}
                  </ul>
                </div>
              )}
              <div className="space-y-3">
                <div className="text-sm font-medium">{language === "bn" ? "সাপ্তাহিক সময়সূচী" : "Weekly Schedule"}</div>
                {(exercise.weekly_schedule || []).map((w: any, i: number) => (
                  <div key={i} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-sm">{w.focus}</div>
                      <Badge variant="outline" className="text-xs">{w.no_of_day_in_week} {language === "bn" ? "দিন/সপ্তাহ" : "days/week"}</Badge>
                    </div>
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                      {(w.activities || []).map((a: any, ai: number) => (
                        <div key={ai} className="p-2 border rounded text-sm">
                          <div className="font-medium">{a.name}</div>
                          <div className="text-gray-700 text-xs">{a.type} • {a.intensity}</div>
                          {a.notes && <div className="text-gray-700 text-xs mt-1">{a.notes}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>

      <HealthPlanModal
        patientId={patientId}
        providerId={null}
        open={planModalOpen}
        onOpenChange={(o) => { setPlanModalOpen(o); if (!o) load() }}
      />
    </Card>
  )
}
