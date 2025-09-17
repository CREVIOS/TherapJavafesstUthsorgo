"use client"

import { useState, useEffect, useRef } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Card } from "@/components/ui/card"
import { TestTube, Download, Pill, Calendar, Clock, Video, Stethoscope, FileText, Upload as UploadIcon, X } from "lucide-react"
import { format } from "date-fns"
import { FileUpload } from "@/components/ui/file-upload"
import { uploadPatientReport, listPatientReports, deletePatientReport, type PatientReport, listPatientConsultationTestsByConsultation, listPatientConsultationMedicationsByConsultation, listPatientMedications } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabaseClient"
import { DocumentViewer } from "@/components/reports/DocumentViewer"

type ProviderMap = Record<string, { name: string; specialty?: string; avatar?: string; email?: string; location?: string }>

export type ConsultationDialogProps = {
  trigger: React.ReactNode
  consultation: any
  providerMap: ProviderMap
}

const safeDate = (v?: string | null) => {
  try { return v ? format(new Date(v), "MMM dd, yyyy HH:mm") : '-' } catch { return '-' }
}

export function ConsultationDetailsDialog(props: ConsultationDialogProps) {
  const { trigger, consultation: c, providerMap } = props
  const { toast } = useToast()
  
  const [uploadedReports, setUploadedReports] = useState<PatientReport[]>([])
  const [isLoadingReports, setIsLoadingReports] = useState(false)
  const [viewerReport, setViewerReport] = useState<PatientReport | null>(null)

  // Extract patient ID with proper snake_case mapping
  const patientId = c.patientId || c.patient_id || c.patient?.id
  const providerId = c.providerId || c.provider_id || c.provider?.id
  const consultationId = c.id


  const provider = providerMap[providerId] || { name: 'Consultation' }
  const isCompleted = !!(c.consultationEnd || c.consultation_end)

  // Inline quick uploader state
  const BACKEND_BASE = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8081/api/v1") as string
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [qIsDragging, setQIsDragging] = useState(false)
  const [qIsUploading, setQIsUploading] = useState(false)
  const [qProgress, setQProgress] = useState(0)
  const [qError, setQError] = useState<string| null>(null)
  const [qFile, setQFile] = useState<File | null>(null)

  const MAX_SIZE_BYTES = 10 * 1024 * 1024
  const isAllowedType = (f: File) => f.type.startsWith("image/") || [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ].includes(f.type)

  const resetQuick = () => {
    setQIsUploading(false)
    setQProgress(0)
    setQError(null)
    setQFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleQuickSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > MAX_SIZE_BYTES) { setQError("File too large (max 10MB)"); return }
    if (!isAllowedType(f)) { setQError("Unsupported file type"); return }
    setQFile(f)
    setQError(null)
    startQuickUpload(f)
  }

  const handleQuickDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); e.stopPropagation(); setQIsDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (!f) return
    if (f.size > MAX_SIZE_BYTES) { setQError("File too large (max 10MB)"); return }
    if (!isAllowedType(f)) { setQError("Unsupported file type"); return }
    setQFile(f)
    setQError(null)
    startQuickUpload(f)
  }

  const startQuickUpload = async (f: File) => {
    try {
      if (!patientId) throw new Error('Patient ID not available')
      setQIsUploading(true)
      setQProgress(0)
      // Build form data
      const fd = new FormData()
      fd.append('file', f)
      fd.append('consultationId', consultationId)
      fd.append('title', f.name)
      // Get token
      const { data } = await supabase.auth.getSession()
      const token = data?.session?.access_token
      // Use XHR for progress
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', `${BACKEND_BASE}/patients/${patientId}/reports`)
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setQProgress(Math.round((ev.loaded / ev.total) * 100))
          }
        }
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const report = JSON.parse(xhr.responseText)
              setUploadedReports(prev => [report, ...prev])
            } catch {}
            resolve()
          } else {
            reject(new Error(xhr.responseText || `HTTP ${xhr.status}`))
          }
        }
        xhr.onerror = () => reject(new Error('Network error'))
        xhr.send(fd)
      })
      await loadReports()
      toast({ title: 'Report uploaded', description: 'Your test report has been uploaded.' })
    } catch (err: any) {
      setQError(err?.message || 'Upload failed')
      toast({ title: 'Upload failed', description: err?.message || 'Please try again.', variant: 'destructive' })
    } finally {
      setQIsUploading(false)
      setTimeout(() => { resetQuick() }, 1000)
    }
  }

  // Lazy data: tests, rpc tests, reports, meds when dialog opens
  const [isOpen, setIsOpen] = useState(false)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [rpcTestsByConsultation, setRpcTestsByConsultation] = useState<Record<string, any[]>>({})
  const [medicationsByConsultation, setMedicationsByConsultation] = useState<Record<string, any[]>>({})

  useEffect(() => {
    if (!isOpen || !patientId) return
    const loadAll = async () => {
      setIsLoadingDetails(true)
      try {
        const [rpcTests, rpcMeds, reports, meds] = await Promise.all([
          listPatientConsultationTestsByConsultation(patientId, consultationId),
          listPatientConsultationMedicationsByConsultation(patientId, consultationId),
          listPatientReports(patientId),
          listPatientMedications(patientId)
        ])
        // Map rpc tests and meds to this consultation directly
        const rpcMap: Record<string, any[]> = { [String(consultationId)]: rpcTests || [] }
        setRpcTestsByConsultation(rpcMap)
        const medMap: Record<string, any[]> = { [String(consultationId)]: rpcMeds || [] }
        // Also add patient meds where consultation_id present
        ;(meds || []).forEach((m: any) => {
          const cid = m.consultationId || m.consultation_id
          if (!cid) return
          const key = String(cid)
          if (!medMap[key]) medMap[key] = []
          medMap[key].push(m)
        })
        setMedicationsByConsultation(medMap)
        // Set reports for this dialog only
        const consultationReports = (reports || []).filter(r => (r as any).related_consultation_id === consultationId)
        setUploadedReports(consultationReports as any)
      } finally {
        setIsLoadingDetails(false)
      }
    }
    loadAll()
  }, [isOpen, patientId, consultationId])

  const loadReports = async () => {
    if (!patientId) return
    
    setIsLoadingReports(true)
    try {
      const reports = await listPatientReports(patientId)
      // Filter reports for this consultation
      const consultationReports = reports.filter(report => 
        report.related_consultation_id === consultationId
      )
      setUploadedReports(consultationReports)
    } catch (error) {
      console.error('Error loading reports:', error)
    } finally {
      setIsLoadingReports(false)
    }
  }

  const handleFileUpload = async (file: File, title?: string, testId?: string) => {
    if (!patientId) {
      throw new Error('Patient ID not available')
    }

    try {
      const report = await uploadPatientReport(
        patientId,
        file,
        testId, // testId optional
        consultationId, // consultationId
        title
      )
      
      setUploadedReports(prev => [report, ...prev])
      try { await loadReports() } catch {}
      
      toast({
        title: "Report uploaded successfully",
        description: "Your test report has been uploaded and saved.",
      })
    } catch (error) {
      console.error('Error uploading report:', error)
      throw error
    }
  }

  const handleDeleteReport = async (reportId: string) => {
    if (!patientId) return

    try {
      await deletePatientReport(patientId, reportId)
      setUploadedReports(prev => prev.filter(report => report.id !== reportId))
      
      toast({
        title: "Report deleted",
        description: "The test report has been removed.",
      })
    } catch (error) {
      console.error('Error deleting report:', error)
      toast({
        title: "Error",
        description: "Failed to delete the report. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex w-[100vw] sm:w-full max-w-none sm:max-w-5xl h-[100dvh] sm:h-[90vh] p-0 rounded-none sm:rounded-3xl overflow-hidden border-0 shadow-2xl bg-white">
        {/* Animated gradient header */}
        <div className="h-1 bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-600 animate-gradient-x flex-shrink-0" />
        
        <ScrollArea className="flex-1">
        <div className="bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/20 pb-24 sm:pb-10">
          {/* Enhanced Header with smooth animations */}
          <div className="px-4 sm:px-6 pt-4 pb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-4 group">
              <div className="relative">
                <Avatar className="h-10 w-10 sm:h-12 sm:w-12 ring-2 ring-white shadow-lg group-hover:scale-105 transition-transform duration-300">
                <AvatarImage src={provider.avatar || "/placeholder.svg"} />
                  <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
                    {provider.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </AvatarFallback>
              </Avatar>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                </div>
              </div>
              <div className="space-y-0.5">
                <DialogTitle className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-300">
                  {provider.name}
                </DialogTitle>
                <DialogDescription className="text-sm sm:text-base text-blue-600 font-medium">
                  {provider.specialty || 'General Medicine'}
                </DialogDescription>
                {provider.email && (
                  <div className="text-sm text-gray-600 flex items-center gap-1">
                    <span className="w-1 h-1 bg-gray-400 rounded-full" />
                    {provider.email}
                  </div>
                )}
                {provider.location && (
                  <div className="text-sm text-gray-600 flex items-center gap-1">
                    <span className="w-1 h-1 bg-gray-400 rounded-full" />
                    {provider.location}
                  </div>
                )}
              </div>
            </div>
            <Badge 
              variant="outline" 
              className={`capitalize px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-300 ${
                isCompleted 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100" 
                  : "bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100"
              }`}
            >
              {isCompleted ? 'Completed' : 'In Progress'}
            </Badge>
          </div>
          
          <Separator className="mx-4 sm:mx-6 bg-gradient-to-r from-transparent via-gray-200 to-transparent flex-shrink-0" />

          {/* Enhanced Tabs with smooth transitions */}
          <div className="px-4 sm:px-6 pt-3 sm:pt-4 flex-shrink-0">
            <Tabs defaultValue="overview" className="w-full h-full flex flex-col">
              <TabsList className="grid grid-cols-1 sm:grid-cols-4 w-full h-auto bg-gray-100/50 p-1 rounded-xl gap-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-300 rounded-lg text-sm py-2"
                >
                  <Stethoscope className="w-4 h-4 mr-2" />
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="notes" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-300 rounded-lg text-sm py-2"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Notes
                </TabsTrigger>
                <TabsTrigger 
                  value="reports" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-300 rounded-lg text-sm py-2"
                >
                  <TestTube className="w-4 h-4 mr-2" />
                  Reports & Tests
                </TabsTrigger>
                <TabsTrigger 
                  value="medicines" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-300 rounded-lg text-sm py-2"
                >
                  <Pill className="w-4 h-4 mr-2" />
                  Medicines
                </TabsTrigger>
              </TabsList>
              
              <div>
                <TabsContent value="overview" className="px-2 space-y-4">
                  {/* Consultation Details Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <Card className="p-3 hover:shadow-md transition-shadow duration-300 border-l-4 border-l-blue-500">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-blue-100 rounded-lg">
                          <Calendar className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                          <p className="text-xs text-gray-600 font-medium">Date</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {format(new Date(c.createdAt || c.consultationStart || Date.now()), "MMM dd, yyyy")}
                          </p>
                        </div>
                </div>
                    </Card>

                    <Card className="p-3 hover:shadow-md transition-shadow duration-300 border-l-4 border-l-green-500">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-green-100 rounded-lg">
                          <Clock className="w-4 h-4 text-green-600" />
                </div>
                <div>
                          <p className="text-xs text-gray-600 font-medium">Duration</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {typeof c.durationMinutes === 'number' ? `${c.durationMinutes} min` : '-'}
                          </p>
                </div>
              </div>
                    </Card>

                    <Card className="p-3 hover:shadow-md transition-shadow duration-300 border-l-4 border-l-purple-500">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-purple-100 rounded-lg">
                          <Video className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                          <p className="text-xs text-gray-600 font-medium">Type</p>
                          <p className="text-sm font-semibold text-gray-900 capitalize">
                            {String(c.consultationType || 'video').toLowerCase()}
                          </p>
                </div>
              </div>
                    </Card>

                    <Card className="p-3 hover:shadow-md transition-shadow duration-300 border-l-4 border-l-orange-500">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-orange-100 rounded-lg">
                          <Stethoscope className="w-4 h-4 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-medium">Follow-up</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {c.nextAppointmentRecommended 
                              ? format(new Date(c.nextAppointmentRecommended), 'MMM dd') 
                              : (typeof c.followUpRequired === 'boolean' ? (c.followUpRequired ? 'Yes' : 'No') : '-')
                            }
                          </p>
                        </div>
                      </div>
                    </Card>
                  </div>

                  {/* Consultation Timeline */}
                  <Card className="p-4">
                    <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-600" />
                      Consultation Timeline
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="w-3 h-3 bg-blue-500 rounded-full" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">Consultation Started</p>
                          <p className="text-sm text-gray-600">{safeDate(c.consultationStart || c.consultation_start)}</p>
                        </div>
                      </div>
                      {(c.consultationEnd || c.consultation_end) && (
                        <div className="flex items-center gap-4">
                          <div className="w-3 h-3 bg-green-500 rounded-full" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Consultation Ended</p>
                            <p className="text-sm text-gray-600">{safeDate(c.consultationEnd || c.consultation_end)}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>

                  {/* Vital Signs */}
                  {(c.vitalSigns || c.vital_signs) && typeof (c.vitalSigns || c.vital_signs) === 'object' && Object.keys(c.vitalSigns || c.vital_signs || {}).length > 0 && (
                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-red-600" />
                        Vital Signs
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.entries(c.vitalSigns || c.vital_signs || {}).map(([key, value]) => (
                          <div key={key} className="bg-gray-50 p-3 rounded-lg text-center hover:bg-gray-100 transition-colors duration-200">
                            <p className="text-xs text-gray-600 font-medium mb-1 capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </p>
                            <p className="text-lg font-bold text-gray-900">{String(value)}</p>
                          </div>
                        ))}
                </div>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="notes" className="px-2 space-y-4">
                  {/* Medical Notes */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        Chief Complaint
                      </h3>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.chiefComplaint || c.chief_complaint || 'No chief complaint recorded'}
                        </p>
                      </div>
                    </Card>

                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-green-600" />
                        Physical Examination
                      </h3>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.physicalExamination || c.physical_examination || 'No physical examination notes recorded'}
                        </p>
                      </div>
                    </Card>

                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-600" />
                        History of Present Illness
                      </h3>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.historyPresentIllness || c.history_present_illness || 'No history recorded'}
                        </p>
                      </div>
                    </Card>

                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-orange-600" />
                        Assessment
                      </h3>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.assessment || 'No assessment recorded'}
                        </p>
                      </div>
                    </Card>
              </div>

                  {/* Treatment Plan */}
                  <Card className="p-4">
                    <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-indigo-600" />
                      Treatment Plan
                    </h3>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.plan || 'No treatment plan recorded'}
                        </p>
                      </div>
                    </Card>

                  {/* Prescription Notes */}
                  {typeof (c.prescription || '') === 'string' && (c.prescription || '').trim().length > 0 && (
                    <Card className="p-4 border-l-4 border-l-green-500">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Pill className="w-4 h-4 text-green-600" />
                        Prescription Notes
                      </h3>
                      <div className="bg-green-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.prescription || ''}
                        </p>
                      </div>
                    </Card>
                  )}

                  {/* Medications
                  {Array.isArray(medicationsByConsultation[c.id]) && medicationsByConsultation[c.id].length > 0 && (
                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Pill className="w-4 h-4 text-green-600" />
                        Prescribed Medications
                      </h3>
                      <div className="space-y-2">
                    {medicationsByConsultation[c.id].map((m: any) => (
                          <div key={m.id} className="flex items-center justify-between bg-green-50 p-3 rounded-lg hover:bg-green-100 transition-colors duration-200">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">
                                {(m.medicationName || m.medication_name) ?? 'Medication'}
                              </p>
                              <p className="text-sm text-gray-600">Dosage: {m.dosage}</p>
                            </div>
                            <Badge variant="outline" className="bg-white">
                              {m.frequency || 'As needed'}
                            </Badge>
                      </div>
                    ))}
                  </div>
                    </Card>
                  )} */}

                  {/* Consultation Notes */}
                  {(c.consultationNotes || c.consultation_notes) && (
                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-600" />
                        Additional Notes
                      </h3>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                          {c.consultationNotes || c.consultation_notes}
                        </p>
                      </div>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="reports" className="px-2 space-y-4">
                  {/* Quick Upload */}
                  <Card className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-base font-semibold text-gray-900">Upload a Report</h3>
                    </div>
                    <div
                      className={
                        "relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors " +
                        (qIsDragging ? "border-blue-400 bg-blue-50/40" : "border-gray-200 hover:border-blue-300")
                      }
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setQIsDragging(true) }}
                      onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setQIsDragging(true) }}
                      onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setQIsDragging(false) }}
                      onDrop={handleQuickDrop}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.tiff,.doc,.docx"
                        className="hidden"
                        onChange={handleQuickSelect}
                        disabled={qIsUploading}
                      />
                      <div className="flex flex-col items-center gap-2">
                        <UploadIcon className={qIsDragging ? "w-12 h-12 text-blue-500" : "w-10 h-10 text-gray-400"} />
                        <div className="text-sm text-gray-700">Drag & Drop to Upload</div>
                        <div className="text-xs text-gray-500">or click anywhere in this area</div>
                        <div className="mt-2 flex flex-wrap gap-1 justify-center">
                          <Badge variant="outline" className="text-xs">PDF</Badge>
                          <Badge variant="outline" className="text-xs">JPG</Badge>
                          <Badge variant="outline" className="text-xs">PNG</Badge>
                          <Badge variant="outline" className="text-xs">GIF</Badge>
                          <Badge variant="outline" className="text-xs">DOC</Badge>
                          <Badge variant="outline" className="text-xs">DOCX</Badge>
                        </div>
                        {qFile && (
                          <div className="mt-4 w-full max-w-md text-left">
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="text-sm font-medium text-gray-900 break-words">{qFile.name}</div>
                              <div className="text-xs text-gray-500 mt-0.5">{(qFile.size/1024).toFixed(1)} KB</div>
                              <div className="mt-2 h-2 w-full bg-gray-200 rounded">
                                <div className="h-2 bg-blue-600 rounded" style={{ width: `${qProgress}%` }} />
                              </div>
                              {qError && <div className="text-xs text-red-600 mt-2 break-words">{qError}</div>}
                              {qIsUploading && <div className="text-xs text-gray-600 mt-1">Uploading... {qProgress}%</div>}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* Assigned Tests with Upload Functionality */}
                  {(Array.isArray(rpcTestsByConsultation[c.id]) && rpcTestsByConsultation[c.id].length > 0) && (
                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <TestTube className="w-4 h-4 text-blue-600" />
                    Assigned Tests
                      </h3>
                    
                  
                  {/* RPC Tests */}
                  {Array.isArray(rpcTestsByConsultation[c.id]) && rpcTestsByConsultation[c.id].length > 0 && (
                        <div className="space-y-2">
                      {rpcTestsByConsultation[c.id].map((t) => (
                            <div key={(t as any).test_id || `${t.consultation_id}-${t.test_code}-${t.test_name}`} 
                                 className="bg-blue-50 p-3 rounded-lg hover:bg-blue-100 transition-colors duration-200">
                              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-1 gap-3 sm:gap-4">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-gray-900 truncate">{t.test_name || 'Test'}</p>
                                  <p className="text-sm text-gray-600">Test Code: {t.test_code || 'N/A'}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                  <Badge variant="outline" className="bg-white">
                                    {t.test_code || 'TEST'}
                                  </Badge>
                                  <FileUpload
                                    onUpload={handleFileUpload}
                                    testName={t.test_name || 'Test'}
                                    testId={(t as any).test_id}
                                    disabled={isLoadingReports}
                                  />
                                </div>
                          </div>
                              {t.test_description && (
                                <p className="text-xs text-gray-600 mt-1">{t.test_description}</p>
                              )}
                        </div>
                      ))}
                    </div>
                  )}
                    </Card>
                  )}

                  {/* Uploaded Reports */}
                  <Card className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                        <Download className="w-4 h-4 text-purple-600" />
                        Uploaded Test Reports
                      </h3>
                      {(isLoadingReports || isLoadingDetails) && (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
                          Loading...
                        </div>
                      )}
                </div>
                    
                    {uploadedReports.length > 0 ? (
                      <div className="space-y-2">
                        {uploadedReports.map((report) => (
                          <div key={report.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-purple-50 p-3 rounded-lg hover:bg-purple-100 transition-colors duration-200 group">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <div className="p-1.5 bg-purple-100 rounded-lg">
                                <FileText className="w-3 h-3 text-purple-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">
                                  {report.title || report.file_name || 'Report'}
                                </p>
                                <p className="text-sm text-gray-600">
                                  {report.file_type && (
                                    <span className="capitalize">{report.file_type.split('/')[1]}</span>
                                  )}
                                  {report.file_size_bytes && (
                                    <span className="mx-2">•</span>
                                  )}
                                  {report.file_size_bytes && (
                                    <span>{(report.file_size_bytes / 1024).toFixed(1)} KB</span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:justify-end">
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => setViewerReport(report)}
                                className="bg-purple-600 text-white hover:bg-purple-700"
                              >
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(report.file_url, '_blank')}
                                className="bg-white hover:bg-gray-50"
                              >
                                <Download className="w-3 h-3 mr-1" />
                                Download
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteReport(report.id)}
                                className="bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <UploadIcon className="w-6 h-6 text-gray-400" />
                        </div>
                        <h4 className="text-base font-medium text-gray-900 mb-1">No reports uploaded yet</h4>
                        <p className="text-sm text-gray-600">
                          Upload your test reports using the upload buttons above
                        </p>
                      </div>
                    )}
                  </Card>

                  {/* Legacy Reports (if any)
                  {Array.isArray(reportsByConsultation[c.id]) && reportsByConsultation[c.id].length > 0 && (
                    <Card className="p-4 border-l-4 border-l-yellow-500">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Download className="w-4 h-4 text-yellow-600" />
                        Legacy Reports
                      </h3>
                      <div className="space-y-2">
                    {reportsByConsultation[c.id].map((r) => (
                          <div key={r.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-yellow-50 p-3 rounded-lg hover:bg-yellow-100 transition-colors duration-200">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <div className="p-1.5 bg-yellow-100 rounded-lg">
                                <FileText className="w-3 h-3 text-yellow-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">
                                  {(r as any).title || (r as any).file_type || 'Report'}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open((r as any).file_url, '_blank')}
                              className="bg-white hover:bg-gray-50"
                            >
                              <Download className="w-3 h-3 mr-1" />
                              Download
                            </Button>
                      </div>
                    ))}
                  </div>
                    </Card>
                  )} */}
                    </TabsContent>

                  <TabsContent value="medicines" className="px-2 space-y-4">
                    <Card className="p-4">
                      <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Pill className="w-4 h-4 text-green-600" />
                        Prescribed Medicines
                      </h3>
                      <div className="space-y-2">
                        {(() => {
                          const combined = Array.isArray(medicationsByConsultation[c.id]) ? medicationsByConsultation[c.id] : []
                          if (combined.length === 0) {
                            return <div className="text-sm text-gray-600">No medicines recorded for this consultation.</div>
                          }
                          return combined.map((m: any, idx: number) => (
                            <div key={`${m.id || m.medicationName || idx}`} className="flex items-center justify-between bg-green-50 p-3 rounded-lg hover:bg-green-100 transition-colors duration-200">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">{m.medicationName || m.medication_name || 'Medication'}</p>
                                {(m.dosage || m.frequency) && (
                                  <p className="text-sm text-gray-600 truncate px-3">
                                    {m.dosage ? `Dosage: ${m.dosage}` : ''}
                                  </p>
                                )}
                              </div>
                              {(m.frequency || m.dosage) && (
                                <Badge variant="outline" className="bg-white">{m.frequency || m.dosage}</Badge>
                              )}
                            </div>
                          ))
                        })()}
                      </div>
                    </Card>
                  </TabsContent>
                </div>
            </Tabs>
          </div>
        </div>
        </ScrollArea>
      </DialogContent>
      {viewerReport && (
        <DocumentViewer
          report={{
            id: viewerReport.id,
            file_url: viewerReport.file_url,
            file_name: viewerReport.file_name,
            file_type: viewerReport.file_type,
            title: viewerReport.title,
          }}
          patientId={patientId}
          reportId={viewerReport.id}
          onClose={() => setViewerReport(null)}
          documentOnlyMode
        />
      )}
    </Dialog>
  )
}

export default ConsultationDetailsDialog


