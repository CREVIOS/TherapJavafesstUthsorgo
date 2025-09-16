"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { listHealthPlans, createHealthPlan, updateHealthPlan, deleteHealthPlan, type HealthPlan } from "@/lib/api"

interface HealthPlanModalProps {
  patientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  providerId?: string | null
}

type MonitoringTarget = { component: string; min?: number; max?: number }
type MonitoringThreshold = { component: string; min?: number; max?: number }
interface MonitoringParameter {
  metric_name: string
  unit: string
  frequency: string
  timing: string
  instructions: string
  target_range: MonitoringTarget[]
  critical_range: { thresholds: MonitoringThreshold[]; action: string }
}
interface MonitoringSchedule { parameters: MonitoringParameter[] }

interface DietaryPlan {
  plan_goals: string[]
  general_guidelines: { maintain: string[]; avoid: string[] }
  nutritional_targets: { nutrient: string; target_value: number; unit: string }[]
}

interface ExerciseActivity {
  name: string
  type: string
  intensity: string
  notes?: string
}
interface WeeklyScheduleItem {
  no_of_day_in_week: string
  focus: string
  activities: ExerciseActivity[]
}
interface ExercisePlan {
  plan_goals: string[]
  general_guidelines: { warm_up: string; cool_down: string; avoid: string[] }
  weekly_schedule: WeeklyScheduleItem[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const toStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []

const toMonitoringTarget = (value: unknown): MonitoringTarget => {
  if (!isRecord(value)) return { component: "" }
  return {
    component: typeof value.component === "string" ? value.component : "",
    min: typeof value.min === "number" ? value.min : undefined,
    max: typeof value.max === "number" ? value.max : undefined,
  }
}

const toMonitoringParameter = (value: unknown): MonitoringParameter => {
  if (!isRecord(value)) {
    return {
      metric_name: "",
      unit: "",
      frequency: "",
      timing: "",
      instructions: "",
      target_range: [],
      critical_range: { thresholds: [], action: "" },
    }
  }

  const targetRange = Array.isArray(value.target_range)
    ? value.target_range.map(toMonitoringTarget)
    : []

  const thresholds = Array.isArray(value.critical_range?.thresholds)
    ? value.critical_range.thresholds.map(toMonitoringTarget)
    : []

  return {
    metric_name: typeof value.metric_name === "string" ? value.metric_name : "",
    unit: typeof value.unit === "string" ? value.unit : "",
    frequency: typeof value.frequency === "string" ? value.frequency : "",
    timing: typeof value.timing === "string" ? value.timing : "",
    instructions: typeof value.instructions === "string" ? value.instructions : "",
    target_range: targetRange,
    critical_range: {
      thresholds,
      action: isRecord(value.critical_range) && typeof value.critical_range.action === "string"
        ? value.critical_range.action
        : "",
    },
  }
}

const parseMonitoringSchedule = (value: unknown): MonitoringSchedule => {
  if (!isRecord(value) || !Array.isArray(value.parameters)) {
    return { parameters: [] }
  }
  return { parameters: value.parameters.map(toMonitoringParameter) }
}

const parseDietaryPlan = (value: unknown): DietaryPlan => {
  if (!isRecord(value)) {
    return { plan_goals: [], general_guidelines: { maintain: [], avoid: [] }, nutritional_targets: [] }
  }

  const nutritionalTargets = Array.isArray(value.nutritional_targets)
    ? value.nutritional_targets.map((target): { nutrient: string; target_value: number; unit: string } => {
        if (!isRecord(target)) {
          return { nutrient: "", target_value: 0, unit: "" }
        }
        return {
          nutrient: typeof target.nutrient === "string" ? target.nutrient : "",
          target_value: Number(target.target_value ?? 0),
          unit: typeof target.unit === "string" ? target.unit : "",
        }
      })
    : []

  const guidelines = isRecord(value.general_guidelines)
    ? {
        maintain: toStringArray(value.general_guidelines.maintain),
        avoid: toStringArray(value.general_guidelines.avoid),
      }
    : { maintain: [], avoid: [] }

  return {
    plan_goals: toStringArray(value.plan_goals),
    general_guidelines: guidelines,
    nutritional_targets: nutritionalTargets,
  }
}

const parseExercisePlan = (value: unknown): ExercisePlan => {
  if (!isRecord(value)) {
    return {
      plan_goals: [],
      general_guidelines: { warm_up: "", cool_down: "", avoid: [] },
      weekly_schedule: [],
    }
  }

  const weeklySchedule = Array.isArray(value.weekly_schedule)
    ? value.weekly_schedule.map((item): WeeklyScheduleItem => {
        if (!isRecord(item)) {
          return { no_of_day_in_week: "", focus: "", activities: [] }
        }

        const activities = Array.isArray(item.activities)
          ? item.activities.map((activity): ExerciseActivity => {
              if (!isRecord(activity)) {
                return { name: "", type: "", intensity: "" }
              }
              return {
                name: typeof activity.name === "string" ? activity.name : "",
                type: typeof activity.type === "string" ? activity.type : "",
                intensity: typeof activity.intensity === "string" ? activity.intensity : "",
                notes: typeof activity.notes === "string" ? activity.notes : undefined,
              }
            })
          : []

        return {
          no_of_day_in_week: String(item.no_of_day_in_week ?? ""),
          focus: typeof item.focus === "string" ? item.focus : "",
          activities,
        }
      })
    : []

  const guidelines = isRecord(value.general_guidelines)
    ? {
        warm_up: typeof value.general_guidelines.warm_up === "string" ? value.general_guidelines.warm_up : "",
        cool_down: typeof value.general_guidelines.cool_down === "string" ? value.general_guidelines.cool_down : "",
        avoid: toStringArray(value.general_guidelines.avoid),
      }
    : { warm_up: "", cool_down: "", avoid: [] }

  return {
    plan_goals: toStringArray(value.plan_goals),
    general_guidelines: guidelines,
    weekly_schedule: weeklySchedule,
  }
}

export function HealthPlanModal({ patientId, open, onOpenChange, providerId }: HealthPlanModalProps) {
  const [plans, setPlans] = useState<HealthPlan[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [planName, setPlanName] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [activeTab, setActiveTab] = useState("monitoring")

  // Structured editors state
  const [monitoringState, setMonitoringState] = useState<MonitoringSchedule>({ parameters: [] })
  const [dietaryState, setDietaryState] = useState<DietaryPlan>({
    plan_goals: [],
    general_guidelines: { maintain: [], avoid: [] },
    nutritional_targets: [],
  })
  const [exerciseState, setExerciseState] = useState<ExercisePlan>({
    plan_goals: [],
    general_guidelines: { warm_up: "", cool_down: "", avoid: [] },
    weekly_schedule: [],
  })

  const selectedPlan = useMemo(() => plans.find(p => p.id === selectedId) || null, [plans, selectedId])

  const loadPlans = async () => {
    if (!patientId) return
    setLoading(true)
    setError(null)
    try {
      const data = await listHealthPlans(patientId)
      setPlans(data)
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0].id)
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load health plans"
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) loadPlans()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, patientId])

  useEffect(() => {
    if (!selectedPlan) return
    setPlanName(selectedPlan.plan_name)
    setIsActive(Boolean(selectedPlan.is_active))

    // Map existing JSONB into editor state (fallback to defaults when absent)
    setMonitoringState(parseMonitoringSchedule(selectedPlan.monitoring_schedule))
    setDietaryState(parseDietaryPlan(selectedPlan.dietary_plan))
    setExerciseState(parseExercisePlan(selectedPlan.exercise_plan))
  }, [selectedPlan])

  const onCreateNew = () => {
    setSelectedId(null)
    setPlanName("")
    setIsActive(true)
    setActiveTab("monitoring")
    setMonitoringState({ parameters: [] })
    setDietaryState({ plan_goals: [], general_guidelines: { maintain: [], avoid: [] }, nutritional_targets: [] })
    setExerciseState({ plan_goals: [], general_guidelines: { warm_up: "", cool_down: "", avoid: [] }, weekly_schedule: [] })
  }

  const canSave = planName.trim().length > 0

  const onSave = async () => {
    if (!patientId || !canSave) return
    setSaving(true)
    setError(null)
    try {
      const payload: Parameters<typeof createHealthPlan>[0] = {
        patientId,
        planName: planName.trim(),
        dietaryPlan: dietaryState,
        exercisePlan: exerciseState,
        monitoringSchedule: monitoringState,
        createdBy: providerId || undefined,
        isActive,
      }
      if (!selectedId) {
        const created = await createHealthPlan(payload)
        setPlans(prev => [created, ...prev])
        setSelectedId(created.id)
      } else {
        const updatePayload: Parameters<typeof updateHealthPlan>[1] = {
          planName: payload.planName,
          dietaryPlan: payload.dietaryPlan,
          exercisePlan: payload.exercisePlan,
          monitoringSchedule: payload.monitoringSchedule,
          isActive: payload.isActive,
        }
        const updated = await updateHealthPlan(selectedId, updatePayload)
        setPlans(prev => prev.map(p => p.id === updated.id ? updated : p))
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save health plan"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async () => {
    if (!selectedId) return
    setSaving(true)
    setError(null)
    try {
      await deleteHealthPlan(selectedId)
      setPlans(prev => prev.filter(p => p.id !== selectedId))
      setSelectedId(plans.find(p => p.id !== selectedId)?.id || null)
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to delete health plan"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  // Helpers for dynamic arrays
  const updateMonitoringParam = (idx: number, patch: Partial<MonitoringParameter>) => {
    setMonitoringState(s => {
      const next = [...s.parameters]
      next[idx] = { ...next[idx], ...patch }
      return { parameters: next }
    })
  }
  const addMonitoringParam = () => setMonitoringState(s => ({ parameters: [...s.parameters, {
    metric_name: "",
    unit: "",
    frequency: "",
    timing: "",
    instructions: "",
    target_range: [],
    critical_range: { thresholds: [], action: "" },
  }] }))
  const removeMonitoringParam = (idx: number) => setMonitoringState(s => ({ parameters: s.parameters.filter((_, i) => i !== idx) }))

  const addTargetRange = (pIdx: number) => setMonitoringState(s => {
    const next = [...s.parameters]
    const tgt = [...(next[pIdx].target_range || [])]
    tgt.push({ component: "", min: undefined, max: undefined })
    next[pIdx] = { ...next[pIdx], target_range: tgt }
    return { parameters: next }
  })
  const updateTargetRange = (pIdx: number, tIdx: number, patch: Partial<MonitoringTarget>) => setMonitoringState(s => {
    const next = [...s.parameters]
    const tr = [...(next[pIdx].target_range || [])]
    tr[tIdx] = { ...tr[tIdx], ...patch }
    next[pIdx] = { ...next[pIdx], target_range: tr }
    return { parameters: next }
  })
  const removeTargetRange = (pIdx: number, tIdx: number) => setMonitoringState(s => {
    const next = [...s.parameters]
    const tr = [...(next[pIdx].target_range || [])]
    tr.splice(tIdx, 1)
    next[pIdx] = { ...next[pIdx], target_range: tr }
    return { parameters: next }
  })

  const addThreshold = (pIdx: number) => setMonitoringState(s => {
    const next = [...s.parameters]
    const th = [...(next[pIdx].critical_range?.thresholds || [])]
    th.push({ component: "", min: undefined, max: undefined })
    next[pIdx] = { ...next[pIdx], critical_range: { ...next[pIdx].critical_range, thresholds: th } }
    return { parameters: next }
  })
  const updateThreshold = (pIdx: number, thIdx: number, patch: Partial<MonitoringThreshold>) => setMonitoringState(s => {
    const next = [...s.parameters]
    const th = [...(next[pIdx].critical_range?.thresholds || [])]
    th[thIdx] = { ...th[thIdx], ...patch }
    next[pIdx] = { ...next[pIdx], critical_range: { ...next[pIdx].critical_range, thresholds: th } }
    return { parameters: next }
  })
  const removeThreshold = (pIdx: number, thIdx: number) => setMonitoringState(s => {
    const next = [...s.parameters]
    const th = [...(next[pIdx].critical_range?.thresholds || [])]
    th.splice(thIdx, 1)
    next[pIdx] = { ...next[pIdx], critical_range: { ...next[pIdx].critical_range, thresholds: th } }
    return { parameters: next }
  })

  const addDietGoal = (v: string) => v && setDietaryState(s => ({ ...s, plan_goals: [...s.plan_goals, v] }))
  const removeDietGoal = (i: number) => setDietaryState(s => ({ ...s, plan_goals: s.plan_goals.filter((_, idx) => idx !== i) }))
  const addMaintain = (v: string) => v && setDietaryState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, maintain: [...s.general_guidelines.maintain, v] } }))
  const removeMaintain = (i: number) => setDietaryState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, maintain: s.general_guidelines.maintain.filter((_, idx) => idx !== i) } }))
  const addAvoid = (v: string) => v && setDietaryState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, avoid: [...s.general_guidelines.avoid, v] } }))
  const removeAvoid = (i: number) => setDietaryState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, avoid: s.general_guidelines.avoid.filter((_, idx) => idx !== i) } }))
  const addNutrient = () => setDietaryState(s => ({ ...s, nutritional_targets: [...s.nutritional_targets, { nutrient: "", target_value: 0, unit: "" }] }))
  const updateNutrient = (i: number, patch: Partial<{ nutrient: string; target_value: number; unit: string }>) => setDietaryState(s => {
    const nt = [...s.nutritional_targets]
    nt[i] = { ...nt[i], ...patch }
    return { ...s, nutritional_targets: nt }
  })
  const removeNutrient = (i: number) => setDietaryState(s => ({ ...s, nutritional_targets: s.nutritional_targets.filter((_, idx) => idx !== i) }))

  const addExGoal = (v: string) => v && setExerciseState(s => ({ ...s, plan_goals: [...s.plan_goals, v] }))
  const removeExGoal = (i: number) => setExerciseState(s => ({ ...s, plan_goals: s.plan_goals.filter((_, idx) => idx !== i) }))
  const addExAvoid = (v: string) => v && setExerciseState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, avoid: [...s.general_guidelines.avoid, v] } }))
  const removeExAvoid = (i: number) => setExerciseState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, avoid: s.general_guidelines.avoid.filter((_, idx) => idx !== i) } }))
  const addWeek = () => setExerciseState(s => ({ ...s, weekly_schedule: [...s.weekly_schedule, { no_of_day_in_week: "", focus: "", activities: [] }] }))
  const updateWeek = (i: number, patch: Partial<WeeklyScheduleItem>) => setExerciseState(s => {
    const ws = [...s.weekly_schedule]
    ws[i] = { ...ws[i], ...patch }
    return { ...s, weekly_schedule: ws }
  })
  const removeWeek = (i: number) => setExerciseState(s => ({ ...s, weekly_schedule: s.weekly_schedule.filter((_, idx) => idx !== i) }))
  const addActivity = (wi: number) => setExerciseState(s => {
    const ws = [...s.weekly_schedule]
    const acts = [...(ws[wi].activities || [])]
    acts.push({ name: "", type: "", intensity: "", notes: "" })
    ws[wi] = { ...ws[wi], activities: acts }
    return { ...s, weekly_schedule: ws }
  })
  const updateActivity = (wi: number, ai: number, patch: Partial<ExerciseActivity>) => setExerciseState(s => {
    const ws = [...s.weekly_schedule]
    const acts = [...(ws[wi].activities || [])]
    acts[ai] = { ...acts[ai], ...patch }
    ws[wi] = { ...ws[wi], activities: acts }
    return { ...s, weekly_schedule: ws }
  })
  const removeActivity = (wi: number, ai: number) => setExerciseState(s => {
    const ws = [...s.weekly_schedule]
    const acts = [...(ws[wi].activities || [])]
    acts.splice(ai, 1)
    ws[wi] = { ...ws[wi], activities: acts }
    return { ...s, weekly_schedule: ws }
  })

  // Input buffer states for simple list additions
  const [dietGoalInput, setDietGoalInput] = useState("")
  const [dietMaintainInput, setDietMaintainInput] = useState("")
  const [dietAvoidInput, setDietAvoidInput] = useState("")
  const [exGoalInput, setExGoalInput] = useState("")
  const [exAvoidInput, setExAvoidInput] = useState("")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] max-h-[90vh] p-0">
        <DialogHeader className="px-4 py-3 border-b">
          <DialogTitle>Health Plans</DialogTitle>
        </DialogHeader>
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-56px)]">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-4 border rounded p-2 space-y-2 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <div className="font-medium">Plans</div>
              <Button size="sm" onClick={onCreateNew}>New</Button>
            </div>
            {loading ? (
              <div className="text-sm text-gray-500">Loading…</div>
            ) : (
              <div className="space-y-1 flex-1 overflow-auto">
                {plans.map(plan => (
                  <button
                    key={plan.id}
                    className={`w-full text-left p-2 rounded border ${selectedId === plan.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'}`}
                    onClick={() => setSelectedId(plan.id)}
                  >
                    <div className="text-sm font-medium truncate">{plan.plan_name}</div>
                    <div className="text-xs text-gray-500">{plan.is_active ? 'Active' : 'Inactive'}</div>
                  </button>
                ))}
                {plans.length === 0 && (
                  <div className="text-sm text-gray-500">No plans yet.</div>
                )}
              </div>
            )}
          </div>

          <div className="col-span-8 space-y-3">
            <div className="grid gap-1.5">
              <Label>Plan Name</Label>
              <Input value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="e.g., Diabetes Plan - Q3" />
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
                <TabsTrigger value="dietary">Dietary</TabsTrigger>
                <TabsTrigger value="exercise">Exercise</TabsTrigger>
              </TabsList>

              <TabsContent value="monitoring" className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label className="font-medium">Parameters</Label>
                  <Button size="sm" onClick={addMonitoringParam}>Add Parameter</Button>
                </div>
                {monitoringState.parameters.length === 0 && (
                  <div className="text-sm text-gray-500">No parameters. Add one.</div>
                )}
                {monitoringState.parameters.map((p, idx) => (
                  <div key={idx} className="border rounded p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="grid gap-1.5">
                        <Label>Metric Name</Label>
                        <Input value={p.metric_name} onChange={(e) => updateMonitoringParam(idx, { metric_name: e.target.value })} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Unit</Label>
                        <Input value={p.unit} onChange={(e) => updateMonitoringParam(idx, { unit: e.target.value })} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Frequency</Label>
                        <Input value={p.frequency} onChange={(e) => updateMonitoringParam(idx, { frequency: e.target.value })} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Timing</Label>
                        <Input value={p.timing} onChange={(e) => updateMonitoringParam(idx, { timing: e.target.value })} />
                      </div>
                    </div>
                    <div className="grid gap-1.5">
                      <Label>Instructions</Label>
                      <Textarea value={p.instructions} onChange={(e) => updateMonitoringParam(idx, { instructions: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label>Target Range</Label>
                        <Button size="sm" variant="outline" onClick={() => addTargetRange(idx)}>Add Target</Button>
                      </div>
                      {p.target_range?.map((t, ti) => (
                        <div key={ti} className="grid grid-cols-4 gap-2 items-end">
                          <div className="grid gap-1.5">
                            <Label>Component</Label>
                            <Input value={t.component} onChange={(e) => updateTargetRange(idx, ti, { component: e.target.value })} />
                          </div>
                          <div className="grid gap-1.5">
                            <Label>Min</Label>
                            <Input type="number" value={t.min ?? ""} onChange={(e) => updateTargetRange(idx, ti, { min: e.target.value === "" ? undefined : Number(e.target.value) })} />
                          </div>
                          <div className="grid gap-1.5">
                            <Label>Max</Label>
                            <Input type="number" value={t.max ?? ""} onChange={(e) => updateTargetRange(idx, ti, { max: e.target.value === "" ? undefined : Number(e.target.value) })} />
                          </div>
                          <div className="flex justify-end">
                            <Button size="sm" variant="outline" onClick={() => removeTargetRange(idx, ti)}>Remove</Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label>Critical Range Thresholds</Label>
                        <Button size="sm" variant="outline" onClick={() => addThreshold(idx)}>Add Threshold</Button>
                      </div>
                      {p.critical_range?.thresholds?.map((t, ti) => (
                        <div key={ti} className="grid grid-cols-4 gap-2 items-end">
                          <div className="grid gap-1.5">
                            <Label>Component</Label>
                            <Input value={t.component} onChange={(e) => updateThreshold(idx, ti, { component: e.target.value })} />
                          </div>
                          <div className="grid gap-1.5">
                            <Label>Min</Label>
                            <Input type="number" value={t.min ?? ""} onChange={(e) => updateThreshold(idx, ti, { min: e.target.value === "" ? undefined : Number(e.target.value) })} />
                          </div>
                          <div className="grid gap-1.5">
                            <Label>Max</Label>
                            <Input type="number" value={t.max ?? ""} onChange={(e) => updateThreshold(idx, ti, { max: e.target.value === "" ? undefined : Number(e.target.value) })} />
                          </div>
                          <div className="flex justify-end">
                            <Button size="sm" variant="outline" onClick={() => removeThreshold(idx, ti)}>Remove</Button>
                          </div>
                        </div>
                      ))}
                      <div className="grid gap-1.5">
                        <Label>Critical Action</Label>
                        <Textarea value={p.critical_range?.action || ""} onChange={(e) => updateMonitoringParam(idx, { critical_range: { ...(p.critical_range || { thresholds: [], action: "" }), action: e.target.value } })} />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button size="sm" variant="outline" onClick={() => removeMonitoringParam(idx)}>Remove Parameter</Button>
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="dietary" className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Input placeholder="Add plan goal" value={dietGoalInput} onChange={(e) => setDietGoalInput(e.target.value)} />
                      <Button size="sm" onClick={() => { addDietGoal(dietGoalInput.trim()); setDietGoalInput("") }}>Add</Button>
                    </div>
                    <div className="space-y-1">
                      {dietaryState.plan_goals.map((g, i) => (
                        <div key={i} className="flex items-center justify-between border rounded p-2 text-sm">
                          <span>{g}</span>
                          <Button size="sm" variant="outline" onClick={() => removeDietGoal(i)}>Remove</Button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="font-medium">General Guidelines</div>
                    <div className="flex items-center gap-2">
                      <Input placeholder="Maintain..." value={dietMaintainInput} onChange={(e) => setDietMaintainInput(e.target.value)} />
                      <Button size="sm" onClick={() => { addMaintain(dietMaintainInput.trim()); setDietMaintainInput("") }}>Add</Button>
                    </div>
                    <div className="space-y-1">
                      {dietaryState.general_guidelines.maintain.map((g, i) => (
                        <div key={i} className="flex items-center justify-between border rounded p-2 text-sm">
                          <span>{g}</span>
                          <Button size="sm" variant="outline" onClick={() => removeMaintain(i)}>Remove</Button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <Input placeholder="Avoid..." value={dietAvoidInput} onChange={(e) => setDietAvoidInput(e.target.value)} />
                      <Button size="sm" onClick={() => { addAvoid(dietAvoidInput.trim()); setDietAvoidInput("") }}>Add</Button>
                    </div>
                    <div className="space-y-1">
                      {dietaryState.general_guidelines.avoid.map((g, i) => (
                        <div key={i} className="flex items-center justify-between border rounded p-2 text-sm">
                          <span>{g}</span>
                          <Button size="sm" variant="outline" onClick={() => removeAvoid(i)}>Remove</Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Nutritional Targets</Label>
                    <Button size="sm" variant="outline" onClick={addNutrient}>Add Target</Button>
                  </div>
                  {dietaryState.nutritional_targets.map((n, i) => (
                    <div key={i} className="grid grid-cols-4 gap-2 items-end">
                      <div className="grid gap-1.5">
                        <Label>Nutrient</Label>
                        <Input value={n.nutrient} onChange={(e) => updateNutrient(i, { nutrient: e.target.value })} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Target Value</Label>
                        <Input type="number" value={n.target_value} onChange={(e) => updateNutrient(i, { target_value: Number(e.target.value || 0) })} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Unit</Label>
                        <Input value={n.unit} onChange={(e) => updateNutrient(i, { unit: e.target.value })} />
                      </div>
                      <div className="flex justify-end">
                        <Button size="sm" variant="outline" onClick={() => removeNutrient(i)}>Remove</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="exercise" className="space-y-3">
                <div className="grid gap-1.5">
                  <div className="font-medium">Plan Goals</div>
                  <div className="flex items-center gap-2">
                    <Input placeholder="Add goal" value={exGoalInput} onChange={(e) => setExGoalInput(e.target.value)} />
                    <Button size="sm" onClick={() => { addExGoal(exGoalInput.trim()); setExGoalInput("") }}>Add</Button>
                  </div>
                  <div className="space-y-1">
                    {exerciseState.plan_goals.map((g, i) => (
                      <div key={i} className="flex items-center justify-between border rounded p-2 text-sm">
                        <span>{g}</span>
                        <Button size="sm" variant="outline" onClick={() => removeExGoal(i)}>Remove</Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <div className="font-medium">General Guidelines</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="grid gap-1.5">
                      <Label>Warm Up</Label>
                      <Textarea value={exerciseState.general_guidelines.warm_up} onChange={(e) => setExerciseState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, warm_up: e.target.value } }))} />
                    </div>
                    <div className="grid gap-1.5">
                      <Label>Cool Down</Label>
                      <Textarea value={exerciseState.general_guidelines.cool_down} onChange={(e) => setExerciseState(s => ({ ...s, general_guidelines: { ...s.general_guidelines, cool_down: e.target.value } }))} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input placeholder="Avoid..." value={exAvoidInput} onChange={(e) => setExAvoidInput(e.target.value)} />
                    <Button size="sm" onClick={() => { addExAvoid(exAvoidInput.trim()); setExAvoidInput("") }}>Add</Button>
                  </div>
                  <div className="space-y-1">
                    {exerciseState.general_guidelines.avoid.map((g, i) => (
                      <div key={i} className="flex items-center justify-between border rounded p-2 text-sm">
                        <span>{g}</span>
                        <Button size="sm" variant="outline" onClick={() => removeExAvoid(i)}>Remove</Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Weekly Schedule</Label>
                    <Button size="sm" variant="outline" onClick={addWeek}>Add Week</Button>
                  </div>
                  {exerciseState.weekly_schedule.map((w, wi) => (
                    <div key={wi} className="border rounded p-3 space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="grid gap-1.5">
                          <Label>Days/Week</Label>
                          <Input value={w.no_of_day_in_week} onChange={(e) => updateWeek(wi, { no_of_day_in_week: e.target.value })} />
                        </div>
                        <div className="grid gap-1.5 col-span-2">
                          <Label>Focus</Label>
                          <Input value={w.focus} onChange={(e) => updateWeek(wi, { focus: e.target.value })} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label>Activities</Label>
                          <Button size="sm" variant="outline" onClick={() => addActivity(wi)}>Add Activity</Button>
                        </div>
                        {w.activities.map((a, ai) => (
                          <div key={ai} className="grid grid-cols-4 gap-2 items-end">
                            <div className="grid gap-1.5">
                              <Label>Name</Label>
                              <Input value={a.name} onChange={(e) => updateActivity(wi, ai, { name: e.target.value })} />
                            </div>
                            <div className="grid gap-1.5">
                              <Label>Type</Label>
                              <Input value={a.type} onChange={(e) => updateActivity(wi, ai, { type: e.target.value })} />
                            </div>
                            <div className="grid gap-1.5">
                              <Label>Intensity</Label>
                              <Input value={a.intensity} onChange={(e) => updateActivity(wi, ai, { intensity: e.target.value })} />
                            </div>
                            <div className="grid gap-1.5 col-span-1">
                              <Label>Notes</Label>
                              <Input value={a.notes || ""} onChange={(e) => updateActivity(wi, ai, { notes: e.target.value })} />
                            </div>
                            <div className="flex justify-end col-span-4">
                              <Button size="sm" variant="outline" onClick={() => removeActivity(wi, ai)}>Remove Activity</Button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end">
                        <Button size="sm" variant="outline" onClick={() => removeWeek(wi)}>Remove Week</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            {error && <div className="text-sm text-red-600">{error}</div>}

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
              </label>
              <div className="ml-auto flex gap-2">
                {selectedId && <Button variant="outline" onClick={onDelete} disabled={saving}>Delete</Button>}
                <Button onClick={onSave} disabled={!canSave || saving}>{selectedId ? 'Update' : 'Create'}</Button>
              </div>
            </div>
          </div>
        </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default HealthPlanModal
