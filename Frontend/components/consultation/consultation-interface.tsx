"use client"

import { useState, useEffect, useRef, Suspense } from "react"
import { PatientInfoPanel } from "./patient-info-panel"
import { AIAssistantSidebar } from "./ai-assistant-sidebar"
import { ConsultationNotes } from "./consultation-notes"
import { TestLabManagement } from "./test-lab-management"
import { TreatmentPlanBuilder } from "./treatment-plan-builder"
import HealthPlanModal from "@/components/patient/health-plan-modal"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Globe, AlertTriangle, Mic, MicOff, Camera, CameraOff, PhoneOff, Video, Save, CheckCircle, FileText, Printer, MonitorUp, MonitorX } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { AgoraCall } from "./agora-call"
import { useAuth } from "@/contexts/auth-context"
import { apiGet, getConsultationRecordByAppointment, createConsultationRecord, updateConsultationRecord, getCompleteConsultationByAppointment, listHealthPlans, setConsultationStart, setConsultationEnd, updateConsultationFollowUp } from "@/lib/api"
import { DoctorMedicationsPanel } from "./doctor-medications-panel"
import { useToast } from "@/hooks/use-toast"
import { SymptomInputPanel } from "@/components/diagnostics/symptom-input-panel"
import { EnhancedBodyDiagram } from "@/components/diagnostics/enhanced-body-diagram"
import { PrescriptionPrintButton } from "./prescription-pdf"
import { transformConsultationToPrescription, validatePrescriptionData } from "@/lib/prescription-helpers"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"


export function ConsultationInterface() {
  const [language, setLanguage] = useState<"en" | "bn">("en")
  const [emergencyMode, setEmergencyMode] = useState(false)
  const params = useSearchParams()
  const appointmentId = params.get("appointmentId") || ""
  const patientId = params.get("patientId") || ""
  const { state } = useAuth()
  const [recordId, setRecordId] = useState<string|undefined>(undefined)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  const isValidUuid = (v: string) => /^[0-9a-fA-F-]{36}$/.test(v)

  // Local state to map into consultation record
  const [symptoms, setSymptoms] = useState("")
  const [selectedAreas, setSelectedAreas] = useState<string[]>([])
  const [areaDetails, setAreaDetails] = useState<{ painIntensity: Record<string, number>; areaSymptoms: Record<string, string> }>({ painIntensity: {}, areaSymptoms: {} })
  const [hpi, setHpi] = useState("")
  const [exam, setExam] = useState("")
  const [assessment, setAssessment] = useState("")
  const [plan, setPlan] = useState("")
  const [prescription, setPrescription] = useState("")
  const [vitals, setVitals] = useState<Record<string, any>>({})
  const [analysisResult, setAnalysisResult] = useState<any | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [providerNotes, setProviderNotes] = useState("")
  const [followUpRequired, setFollowUpRequired] = useState(false)
  const [followUpInstructions, setFollowUpInstructions] = useState("")
  const [nextAppointmentDate, setNextAppointmentDate] = useState<string>("")
  const [consultationStart, setConsultationStartState] = useState<string>("")
  const [consultationEnd, setConsultationEndState] = useState<string>("")

  // Health plan modal & active plan preview
  const [planModalOpen, setPlanModalOpen] = useState(false)
  const [activePlan, setActivePlan] = useState<any | null>(null)
  const [loadingPlan, setLoadingPlan] = useState(false)

  // Prescription state
  const [loadingPrescription, setLoadingPrescription] = useState(false)
  const [prescriptionDialogOpen, setPrescriptionDialogOpen] = useState(false)
  const [prescriptionData, setPrescriptionData] = useState<any>(null)

  // Video call state
  const callRef = useRef<any>(null)
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [joined, setJoined] = useState(false)
  const [callReady, setCallReady] = useState(false)
  const [channel, setChannel] = useState<string | null>(null)
  const [screenSharing, setScreenSharing] = useState(false)

  useEffect(() => {
    const load = async () => {
      if (!appointmentId) return
      try {
        const existing = await getConsultationRecordByAppointment(appointmentId)
        if (existing && (existing as any).id) {
          setRecordId((existing as any).id)
          // Preload fields
          setSymptoms(existing.chiefComplaint || "")
          setHpi(existing.historyPresentIllness || existing.consultationNotes || "")
          setExam(existing.physicalExamination || "")
          setAssessment(existing.assessment || "")
          setPlan(existing.plan || "")
          setPrescription(existing.prescription || "")
          setVitals(existing.vitalSigns || {})
          setProviderNotes((existing as any).providerNotes || "")
          setFollowUpRequired(Boolean((existing as any).followUpRequired))
          setFollowUpInstructions((existing as any).followUpInstructions || "")
          setNextAppointmentDate((existing as any).nextAppointmentRecommended || "")
          setConsultationStartState((existing as any).consultationStart || "")
          setConsultationEndState((existing as any).consultationEnd || "")
          const dr = (existing.diagnosticResults || {}) as any
          if (dr.selectedAreas) setSelectedAreas(dr.selectedAreas)
          if (dr.areaSymptoms || dr.painIntensity) setAreaDetails({
            painIntensity: dr.painIntensity || {},
            areaSymptoms: dr.areaSymptoms || {}
          })
        }
      } catch {}
    }
    load()
  }, [appointmentId])

  useEffect(() => {
    const loadActivePlan = async () => {
      if (!patientId) return
      setLoadingPlan(true)
      try {
        const plans = await listHealthPlans(patientId, true)
        setActivePlan(plans && plans.length ? plans[0] : null)
      } catch {
        setActivePlan(null)
      } finally {
        setLoadingPlan(false)
      }
    }
    loadActivePlan()
  }, [patientId])

  // Resolve channel: use query param if provided; else find from provider's appointments
  useEffect(() => {
    const initChannel = async () => {
      const qpChannel = params.get("channel")
      const appointmentId = params.get("appointmentId")
      if (qpChannel && qpChannel.trim()) {
        setChannel(qpChannel)
        return
      }
      if (!appointmentId) return
      try {
        // Try provider's appointments (doctor view)
        const { apiGet } = await import("@/lib/api")
        if (state.user?.id) {
          try {
            const list = await apiGet<any[]>(`/appointments/provider/${state.user.id}/all`)
            const found = (list || []).find((a: any) => String(a.id) === String(appointmentId))
            const v = found?.video_room || found?.videoRoom
            if (v) { setChannel(v); return }
          } catch {}
          // Fallback: patient upcoming
          try {
            const ups = await apiGet<any[]>(`/appointments/patient/${state.user.id}/upcoming`)
            const found = (ups || []).find((a: any) => String(a.id) === String(appointmentId))
            const v = found?.video_room || found?.videoRoom
            if (v) { setChannel(v); return }
          } catch {}
        }
      } finally {
        // no-op
      }
    }
    initChannel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, state.user?.id])

  // Handle prescription generation
  const handleGeneratePrescription = async () => {
    if (!appointmentId || !isValidUuid(appointmentId) || !recordId) {
      toast({
        title: "Error",
        description: "Please save the consultation first before generating prescription (invalid appointment).",
        variant: "destructive"
      })
      return
    }

    setLoadingPrescription(true)
    try {
      // First, save any unsaved changes
      await saveConsultationRecord()

      // Get complete consultation data
      let completeData = await getCompleteConsultationByAppointment(appointmentId)
      if (!completeData) {
        // Fallback: assemble manually from available endpoints
        const [profile, providerInfo, providerAppointments] = await Promise.all([
          patientId ? apiGet<any>(`/users/${patientId}`) : Promise.resolve(null),
          state.user?.id ? apiGet<any>(`/providers/${state.user.id}`) : Promise.resolve(null),
          state.user?.id ? apiGet<any[]>(`/appointments/provider/${state.user.id}/all`) : Promise.resolve([]),
        ])
        const foundAppt = (providerAppointments || []).find((a: any) => String(a.id) === String(appointmentId))
        completeData = {
          consultation: {
            id: recordId as string,
            appointmentId: appointmentId,
            consultationType: (foundAppt?.consultation_type || 'VIDEO') as any,
            consultationNotes: hpi || undefined,
            chiefComplaint: symptoms || undefined,
            historyPresentIllness: hpi || undefined,
            physicalExamination: exam || undefined,
            assessment: assessment || undefined,
            plan: plan || undefined,
            prescription: prescription || undefined,
            vitalSigns: Object.keys(vitals).length ? vitals : undefined,
            diagnosticResults: selectedAreas.length ? { selectedAreas, areaSymptoms: areaDetails.areaSymptoms, painIntensity: areaDetails.painIntensity } : undefined,
            patientId: patientId,
            providerId: state.user?.id || '',
          },
          appointment: foundAppt || { id: appointmentId, appointment_date: new Date().toISOString(), start_time: '00:00:00', duration_minutes: 30, patient_id: patientId, provider_id: state.user?.id || '' },
          patient: profile ? {
            id: profile.id || patientId,
            userId: profile.id || patientId,
            firstName: (profile.name || profile.firstName || '').split(' ')[0] || (profile.firstName || ''),
            lastName: (profile.name || '').split(' ').slice(1).join(' ') || (profile.lastName || ''),
            email: profile.email || '',
            phoneNumber: profile.phone || profile.phoneNumber || '',
            dateOfBirth: profile.dateOfBirth || profile.dob || undefined,
            gender: profile.gender || undefined,
            address: profile.address || '',
            medicalHistory: profile.medicalHistory || undefined,
            allergies: profile.allergies || [],
            currentMedications: [],
            emergencyContact: profile.emergencyContact ? {
              name: profile.emergencyContact.name,
              relationship: profile.emergencyContact.relation || profile.emergencyContact.relationship,
              phoneNumber: profile.emergencyContact.phone,
            } : undefined,
          } : {
            id: patientId,
            userId: patientId,
            firstName: '',
            lastName: '',
            email: '',
          } as any,
          provider: providerInfo ? {
            id: providerInfo.id || state.user?.id || '',
            userId: providerInfo.userId || providerInfo.id || '',
            firstName: providerInfo.firstName || (state.user?.name?.split(' ')[0] || ''),
            lastName: providerInfo.lastName || (state.user?.name?.split(' ').slice(1).join(' ') || ''),
            email: providerInfo.email || state.user?.email || '',
            phoneNumber: providerInfo.phoneNumber || '',
            specialization: providerInfo.specialization || 'General Medicine',
            licenseNumber: providerInfo.licenseNumber || 'UNKNOWN',
            hospitalAffiliation: providerInfo.hospitalAffiliation || undefined,
          } : {
            id: state.user?.id || '',
            userId: state.user?.id || '',
            firstName: state.user?.name?.split(' ')[0] || '',
            lastName: state.user?.name?.split(' ').slice(1).join(' ') || '',
            email: state.user?.email || '',
            specialization: 'General Medicine',
            licenseNumber: 'UNKNOWN',
          } as any,
        }
      }

      // Transform data to prescription format
      const prescriptionData = transformConsultationToPrescription(completeData)

      // Validate prescription data
      const validationErrors = validatePrescriptionData(prescriptionData)
      if (validationErrors.length > 0) {
        toast({
          title: "Validation Error",
          description: `Please complete the following: ${validationErrors.join(', ')}`,
          variant: "destructive"
        })
        return
      }

      setPrescriptionData(prescriptionData)
      setPrescriptionDialogOpen(true)

    } catch (error) {
      console.error('Error generating prescription:', error)
      toast({
        title: "Error",
        description: "Failed to generate prescription. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoadingPrescription(false)
    }
  }

  // Save consultation record helper
  const saveConsultationRecord = async () => {
    if (!appointmentId || !isValidUuid(appointmentId)) {
      toast({ title: "Invalid appointment", description: "Missing or invalid appointment ID.", variant: "destructive" })
      return
    }

    const payload: any = {
      appointmentId,
      consultationType: channel ? 'VIDEO' : 'PERSON',
      consultationNotes: hpi || undefined,
      chiefComplaint: symptoms || undefined,
      historyPresentIllness: hpi || undefined,
      physicalExamination: exam || undefined,
      assessment: assessment || undefined,
      plan: plan || undefined,
      prescription: prescription || undefined,
      vitalSigns: Object.keys(vitals).length ? vitals : undefined,
      diagnosticResults: selectedAreas.length ? { selectedAreas, areaSymptoms: areaDetails.areaSymptoms, painIntensity: areaDetails.painIntensity } : undefined,
      providerNotes: providerNotes || undefined,
      followUpRequired: followUpRequired || undefined,
      followUpInstructions: followUpInstructions || undefined,
      nextAppointmentRecommended: nextAppointmentDate || undefined,
    }

    try {
      if (!recordId) {
        const created = await createConsultationRecord(payload)
        setRecordId(created.id)
      } else {
        await updateConsultationRecord(recordId, payload)
      }
    } catch (e: any) {
      toast({ title: "Save failed", description: e?.message || "Could not save consultation.", variant: "destructive" })
      throw e
    }
  }

  return (
    <TooltipProvider>
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Patient Consultation</h1>
          {emergencyMode && (
            <Badge variant="destructive" className="animate-pulse">
              <AlertTriangle className="w-3 h-3 mr-1" />
              Emergency Case
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setLanguage(language === "en" ? "bn" : "en")}
              >
                <Globe className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{language === "en" ? "Switch to Bangla" : "Switch to English"}</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                disabled={saving || !appointmentId}
                onClick={async () => {
              if (!appointmentId) return
              setSaving(true)
              try {
                const payload: any = {
                  appointmentId,
                  consultationType: channel ? 'VIDEO' : 'PERSON',
                  consultationNotes: hpi || undefined,
                  chiefComplaint: symptoms || undefined,
                  historyPresentIllness: hpi || undefined,
                  physicalExamination: exam || undefined,
                  assessment: assessment || undefined,
                  plan: plan || undefined,
                  prescription: prescription || undefined,
                  vitalSigns: Object.keys(vitals).length ? vitals : undefined,
                  diagnosticResults: selectedAreas.length ? { selectedAreas, areaSymptoms: areaDetails.areaSymptoms, painIntensity: areaDetails.painIntensity } : undefined,
                  providerNotes: providerNotes || undefined,
                  followUpRequired: followUpRequired || undefined,
                  followUpInstructions: followUpInstructions || undefined,
                  nextAppointmentRecommended: nextAppointmentDate || undefined,
                }
                if (!recordId) {
                  const created = await createConsultationRecord(payload)
                  setRecordId(created.id)
                } else {
                  await updateConsultationRecord(recordId, payload)
                }
                toast({ title: "Saved", description: "Consultation record has been saved." })
              } finally {
                setSaving(false)
              }
            }}
          >
            <Save className="w-4 h-4" />
          </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Save consultation record</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                disabled={saving || !appointmentId}
                onClick={async () => {
              if (!appointmentId) return
              setSaving(true)
              try {
                const payload: any = {
                  appointmentId,
                  consultationType: channel ? 'VIDEO' : 'PERSON',
                  consultationNotes: hpi || undefined,
                  chiefComplaint: symptoms || undefined,
                  historyPresentIllness: hpi || undefined,
                  physicalExamination: exam || undefined,
                  assessment: assessment || undefined,
                  plan: plan || undefined,
                  prescription: prescription || undefined,
                  vitalSigns: Object.keys(vitals).length ? vitals : undefined,
                  diagnosticResults: selectedAreas.length ? { selectedAreas, areaSymptoms: areaDetails.areaSymptoms, painIntensity: areaDetails.painIntensity } : undefined,
                }
                const id = recordId ? recordId : (await createConsultationRecord(payload)).id
                setRecordId(id)
                await updateConsultationRecord(id, { consultationNotes: (hpi || "") + "\n\n[Finalized]" } as any)
                toast({ title: "Finalized", description: "Consultation has been finalized." })
              } finally {
                setSaving(false)
              }
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <CheckCircle className="w-4 h-4" />
          </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Finalize consultation</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={emergencyMode ? "destructive" : "outline"}
                size="icon"
                onClick={() => setEmergencyMode(!emergencyMode)}
              >
                <AlertTriangle className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{emergencyMode ? "Disable Emergency Mode" : "Enable Emergency Mode"}</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                disabled={loadingPrescription || !appointmentId}
                onClick={handleGeneratePrescription}
                className="bg-green-50 hover:bg-green-100 border-green-200"
              >
                {loadingPrescription ? (
                  <FileText className="w-4 h-4 animate-spin" />
                ) : (
                  <Printer className="w-4 h-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Generate Prescription PDF</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Patient Information Panel */}
      <PatientInfoPanel language={language} />

      {/* Video Panel (only when channel present) */}
      {channel ? (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden bg-black aspect-video">
            <Suspense fallback={<div className="h-full w-full grid place-items-center text-white">Loading video…</div> }>
              <AgoraCall
                ref={(ref: any) => {
                  (callRef as any).current = ref
                  setCallReady(!!ref)
                  if (ref) setJoined(ref.isJoined())
                }}
                channel={channel}
                uid={state.user?.id || "user"}
              />
            </Suspense>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!callReady}
                  onClick={async () => { const next = !muted; setMuted(next); await (callRef as any).current?.setMuted(next) }}
                  className="h-9 w-9"
                >
                  {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{muted ? "Unmute" : "Mute"}</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!callReady}
                  onClick={async () => { const next = !cameraOff; setCameraOff(next); await (callRef as any).current?.setCameraOff(next) }}
                  className="h-9 w-9"
                >
                  {cameraOff ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{cameraOff ? "Turn Camera On" : "Turn Camera Off"}</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={screenSharing ? "default" : "outline"}
                  size="icon"
                  disabled={!callReady || !joined}
                  onClick={async () => {
                    const api = (callRef as any).current
                    if (!api) return
                    try {
                      if (screenSharing) {
                        await api.stopScreenShare(); setScreenSharing(false)
                      } else {
                        await api.startScreenShare(); setScreenSharing(true)
                      }
                    } catch {}
                  }}
                  className="h-9 w-9"
                >
                  {screenSharing ? <MonitorX className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{screenSharing ? "Stop sharing" : "Share screen"}</p>
              </TooltipContent>
            </Tooltip>
            {!joined ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    disabled={!callReady}
                    onClick={async () => {
                      try {
                        await (callRef as any).current?.join()
                        setJoined(true)
                        // If we have a recordId, mark start
                        if (!recordId) { await saveConsultationRecord() }
                        const id = recordId || (await getConsultationRecordByAppointment(appointmentId))?.id
                        if (id) {
                          try { await setConsultationStart(id, new Date().toISOString()); setConsultationStartState(new Date().toISOString()) } catch {}
                        }
                      } catch {}
                    }}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Video className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Join Call</p>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={async () => {
                      try {
                        await (callRef as any).current?.leave(); setJoined(false)
                        if (recordId) {
                          try { await setConsultationEnd(recordId, new Date().toISOString()); setConsultationEndState(new Date().toISOString()) } catch {}
                        }
                      } catch {}
                    }}
                  >
                    <PhoneOff className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Leave Call</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      ) : null}

      {/* Tabbed Consultation Workspace */}
      <Tabs defaultValue="symptoms" className="w-full">
        <TabsList className="grid grid-cols-7 gap-2">
          <TabsTrigger value="symptoms">{language === "bn" ? "উপসর্গ + AI" : "Symptoms + AI"}</TabsTrigger>
          <TabsTrigger value="body">{language === "bn" ? "বডি ডায়াগ্রাম" : "Body Diagram"}</TabsTrigger>
          <TabsTrigger value="meds">{language === "bn" ? "ওষুধ" : "Medications"}</TabsTrigger>
          <TabsTrigger value="notes">{language === "bn" ? "নোটস" : "Notes"}</TabsTrigger>
          <TabsTrigger value="treatment">{language === "bn" ? "চিকিৎসা পরিকল্পনা" : "Treatment Plan"}</TabsTrigger>
          <TabsTrigger value="tests">{language === "bn" ? "টেস্টস" : "Tests"}</TabsTrigger>
          <TabsTrigger value="followup">{language === "bn" ? "ফলো-আপ" : "Follow-up"}</TabsTrigger>
        </TabsList>

        <TabsContent value="symptoms" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <SymptomInputPanel
                symptoms={symptoms}
                onSymptomsChange={setSymptoms}
                onStartAnalysis={() => {}}
                canStartAnalysis={Boolean(patientId || symptoms.trim())}
                selectedPatient={patientId ? { id: patientId } as any : undefined}
                onAttachAndAnalyze={async (files, text) => {
                  setAnalyzing(true)
                  try {
                    const form = new FormData()
                    form.append("text", text || "")
                    for (const f of files) form.append("files", f)
                    const res = await fetch("https://uthsorgo-ai.onrender.com/multimodal/analyze", { method: "POST", body: form })
                    if (!res.ok) throw new Error(`Analysis failed: ${res.status}`)
                    const data = await res.json()
                    setAnalysisResult(data)
                    if (data.findings) setAssessment(prev => prev || data.findings)
                    if (Array.isArray(data.recommendations) && data.recommendations.length) {
                      const joined = data.recommendations.join("\n- ")
                      setPlan(prev => prev ? prev + "\n\nRecommendations:\n- " + joined : "Recommendations:\n- " + joined)
                    }
                  } finally {
                    setAnalyzing(false)
                  }
                }}
              />
            </div>
            <div>
              <div className="sticky top-24">
                <AIAssistantSidebar language={language} analysisResult={analysisResult} analyzing={analyzing} />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="body" className="mt-4">
          <div className="space-y-4">
            <EnhancedBodyDiagram
              selectedAreas={selectedAreas}
              onAreaSelect={setSelectedAreas}
              selectedPatient={patientId ? { id: patientId } as any : undefined}
              onAreaDetailsChange={setAreaDetails}
            />
            {selectedAreas.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedAreas.map((area) => (
                  <span key={area} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                    {area.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                    {areaDetails.painIntensity?.[area] && (
                      <span className="ml-1 font-semibold">({areaDetails.painIntensity[area]}/10)</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="meds" className="mt-4">
          <DoctorMedicationsPanel consultationId={recordId} />
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <ConsultationNotes language={language} value={hpi} onChange={setHpi} />
          <div className="mt-4 grid grid-cols-1 gap-2">
            <label className="text-sm font-medium">{language === "bn" ? "প্রোভাইডার নোটস" : "Provider Notes"}</label>
            <textarea className="w-full border rounded p-2 min-h-[100px]" value={providerNotes} onChange={(e)=>setProviderNotes(e.target.value)} placeholder={language === "bn" ? "এখানে নোটস লিখুন..." : "Write provider notes..."} />
          </div>
        </TabsContent>

        <TabsContent value="treatment" className="mt-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{language === "bn" ? "ট্রিটমেন্ট প্ল্যান ও লক্ষ্য" : "Treatment Plan & Goals"}</h2>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => setPlanModalOpen(true)}>{language === "bn" ? "প্ল্যানস" : "Open Plans"}</Button>
              </div>
            </div>
            <div className="rounded-lg border p-3">
              {loadingPlan ? (
                <div className="text-sm text-gray-500">Loading plan…</div>
              ) : activePlan ? (
                <div className="space-y-1 text-sm">
                  <div className="font-medium">{activePlan.plan_name}</div>
                  <div className="text-gray-600">Status: {activePlan.is_active ? 'Active' : 'Inactive'}</div>
                  {Array.isArray(activePlan?.exercise_plan?.goals) && activePlan.exercise_plan.goals.length > 0 && (
                    <div className="mt-2">
                      <div className="text-xs font-medium text-gray-700">Goals</div>
                      <ul className="list-disc pl-5 text-xs text-gray-700">
                        {activePlan.exercise_plan.goals.slice(0, 5).map((g: any, i: number) => (
                          <li key={i}>{String(g)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No active plan. Create or select one.</div>
              )}
            </div>
            <TreatmentPlanBuilder language={language} />
          </div>
        </TabsContent>

        <TabsContent value="tests" className="mt-4">
          <TestLabManagement language={language} />
        </TabsContent>

        <TabsContent value="followup" className="mt-4">
          <div className="grid grid-cols-1 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>{language === "bn" ? "ফলো-আপ" : "Follow-up"}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Checkbox id="fu-required" checked={followUpRequired} onCheckedChange={(v)=>setFollowUpRequired(Boolean(v))} />
                  <Label htmlFor="fu-required" className="text-sm">{language === "bn" ? "ফলো-আপ প্রয়োজন" : "Follow-up required"}</Label>
                </div>
                <div className="grid gap-2 max-w-xs">
                  <Label htmlFor="fu-date" className="text-sm font-medium">{language === "bn" ? "পরবর্তী তারিখ" : "Next appointment date"}</Label>
                  <Input id="fu-date" type="date" value={nextAppointmentDate} onChange={(e)=>setNextAppointmentDate(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="fu-notes" className="text-sm font-medium">{language === "bn" ? "ফলো-আপ নির্দেশনা" : "Follow-up instructions"}</Label>
                  <Textarea id="fu-notes" className="min-h-[100px]" value={followUpInstructions} onChange={(e)=>setFollowUpInstructions(e.target.value)} />
                </div>
                <div>
                  <Button onClick={async ()=>{
                    if (!recordId) { await saveConsultationRecord() }
                    if (!recordId && !appointmentId) return
                    const id = recordId || (await getConsultationRecordByAppointment(appointmentId))?.id
                    if (!id) return
                    await updateConsultationFollowUp(id, {
                      followUpRequired,
                      nextAppointmentRecommended: nextAppointmentDate || undefined,
                      followUpInstructions: followUpInstructions || undefined,
                    })
                    toast({ title: language === 'bn' ? 'ফলো-আপ সেভ হয়েছে' : 'Follow-up saved' })
                  }}>Save Follow-up</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <HealthPlanModal
        patientId={patientId}
        providerId={state.user?.id || null}
        open={planModalOpen}
        onOpenChange={(o) => { setPlanModalOpen(o); if (!o) { /* refresh preview after closing */ (async ()=>{ try { const plans = await listHealthPlans(patientId, true); setActivePlan(plans && plans.length ? plans[0] : null) } catch {} })() } }}
      />

      {/* Prescription Dialog */}
      <Dialog open={prescriptionDialogOpen} onOpenChange={setPrescriptionDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Prescription Ready
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-semibold text-green-800 mb-2">✅ Prescription Generated Successfully</h3>
              <p className="text-green-700 text-sm">
                Your prescription has been generated with all consultation details, body diagram annotations,
                and patient information. Review the details below and download the PDF.
              </p>
            </div>

            {prescriptionData && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg">
                <div>
                  <h4 className="font-semibold text-slate-800 mb-2">Patient Information</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="font-medium">Name:</span> {prescriptionData.patientName}</p>
                    <p><span className="font-medium">Age:</span> {prescriptionData.patientAge} years</p>
                    <p><span className="font-medium">Gender:</span> {prescriptionData.patientGender}</p>
                    <p><span className="font-medium">ID:</span> {prescriptionData.patientId}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 mb-2">Consultation Details</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="font-medium">Date:</span> {new Date(prescriptionData.consultationDate).toLocaleDateString()}</p>
                    <p><span className="font-medium">Doctor:</span> Dr. {prescriptionData.doctorName}</p>
                    <p><span className="font-medium">Specialty:</span> {prescriptionData.doctorSpecialty}</p>
                    <p><span className="font-medium">Medications:</span> {prescriptionData.medications?.length || 0} prescribed</p>
                  </div>
                </div>

                {prescriptionData.selectedAreas && prescriptionData.selectedAreas.length > 0 && (
                  <div className="md:col-span-2">
                    <h4 className="font-semibold text-slate-800 mb-2">Body Diagram Areas</h4>
                    <div className="flex flex-wrap gap-2">
                      {prescriptionData.selectedAreas.map((area: string, index: number) => (
                        <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                          {area.split('-').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                          {prescriptionData.painIntensity?.[area] && (
                            <span className="ml-1 font-semibold">({prescriptionData.painIntensity[area]}/10)</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="md:col-span-2">
                  <h4 className="font-semibold text-slate-800 mb-2">Prescribed Medications</h4>
                  <div className="space-y-2">
                    {prescriptionData.medications?.map((med: any, index: number) => (
                      <div key={index} className="bg-white p-3 rounded border">
                        <p className="font-medium">{index + 1}. {med.name}</p>
                        <p className="text-sm text-slate-600">
                          {med.dosage} • {med.frequency} • {med.duration}
                        </p>
                        {med.instructions && (
                          <p className="text-xs text-slate-500 italic">"{med.instructions}"</p>
                        )}
                      </div>
                    )) || <p className="text-slate-500 italic">No medications prescribed</p>}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setPrescriptionDialogOpen(false)}
              >
                Close
              </Button>

              {prescriptionData && (
                <PrescriptionPrintButton
                  prescriptionData={prescriptionData}
                  variant="default"
                  className="bg-blue-600 hover:bg-blue-700"
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </TooltipProvider>
  )
}
