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
import { TestTube, Download, Pill, Calendar, Clock, Video, Stethoscope, FileText, Upload as UploadIcon, X, Brain, AlertTriangle, CheckCircle } from "lucide-react"
import { format } from "date-fns"
import { FileUpload } from "@/components/ui/file-upload"
import { uploadAndAnalyzeTestReport, listPatientReports, deletePatientReport, type PatientReport, listPatientConsultationTests, listPatientMedications } from "@/lib/api"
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
      
      // Explicitly force a session refresh to ensure we have the latest token
      const { data: sessionData, error: sessionError } = await supabase.auth.refreshSession()
      let token = sessionData?.session?.access_token
      
      // If refresh failed, try to get current session
      if (sessionError || !token) {
        const { data } = await supabase.auth.getSession()
        token = data?.session?.access_token
        
        // If still no token, notify user and try one more aggressive approach
        if (!token) {
          // Notify user about authentication issues
          toast({
            title: "Authentication issue",
            description: "We need to refresh your login session. Please wait...",
            duration: 4000,
          })
          
          // Try once more with a brief delay to allow any background auth to complete
          await new Promise(resolve => setTimeout(resolve, 800))
          const { data: lastAttempt } = await supabase.auth.refreshSession()
          token = lastAttempt?.session?.access_token
          
          // Final fallback - try localStorage as a last resort
          if (!token) {
            console.warn('Attempting localStorage token fallback...')
            for (let i = 0; i < localStorage.length; i++) {
              const key = localStorage.key(i)
              if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
                const raw = localStorage.getItem(key)
                if (!raw) continue
                try {
                  const parsed = JSON.parse(raw)
                  token = parsed?.access_token || parsed?.currentSession?.access_token || parsed?.session?.access_token
                  if (token) {
                    console.log('Found token in localStorage backup')
                    break
                  }
                } catch {}
              }
            }
          }
        }
      }
      
      if (!token) {
        throw new Error('Your login session has expired. Please refresh the page or log out and log back in.')
      }
      
      // Use XHR for progress with the token we found
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', `${BACKEND_BASE}/patients/${patientId}/reports`)
        xhr.setRequestHeader('Authorization', `Bearer ${token}`)
        xhr.withCredentials = true // Include cookies for better auth handling
        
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
            } catch (parseErr) {
              console.error('Error parsing response:', parseErr)
            }
            resolve()
          } else if (xhr.status === 401 || xhr.status === 403) {
            // Handle auth errors specifically
            reject(new Error('Your login session has expired. Please refresh the page or log out and log back in.'))
          } else {
            reject(new Error(xhr.responseText || `Upload failed (HTTP ${xhr.status})`))
          }
        }
        
        xhr.onerror = () => reject(new Error('Network error during upload'))
        xhr.send(fd)
      })
      
      await loadReports()
      toast({ 
        title: 'Report uploaded', 
        description: 'Your test report has been uploaded successfully.',
        duration: 4000
      })
    } catch (err: any) {
      console.error("Quick upload failed:", err)
      setQError(err?.message || 'Upload failed')
      toast({ 
        title: 'Upload failed', 
        description: err?.message?.includes('login session') 
          ? err.message
          : 'Upload failed. Please try again or refresh the page.',
        variant: 'destructive',
        duration: 5000
      })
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
        const [rpcTests, reports, meds] = await Promise.all([
          listPatientConsultationTests(patientId),
          listPatientReports(patientId),
          listPatientMedications(patientId)
        ])
        // Map rpc tests and meds to this consultation directly
        const rpcMap: Record<string, any[]> = { [String(consultationId)]: rpcTests || [] }
        setRpcTestsByConsultation(rpcMap)
        const medMap: Record<string, any[]> = { [String(consultationId)]: [] }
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
      const consultationReports = reports.filter((report: PatientReport) => report.related_consultation_id === consultationId)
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
      // First ensure we have a valid authentication token by explicitly refreshing the session
      const { data, error } = await supabase.auth.refreshSession()
      if (error || !data?.session?.access_token) {
        // Try to get a fresh session
        const { data: freshSession } = await supabase.auth.getSession()
        if (!freshSession?.session?.access_token) {
          // If we still don't have a session, try signing in anonymously
          // This is a last resort and may not work depending on your auth settings
          console.warn('No valid session available, attempting to refresh auth...')
          
          // Notify the user about authentication issues
          toast({
            title: "Authentication issue",
            description: "We're having trouble with your login session. Please wait while we try to fix it.",
            duration: 5000,
          })
          
          // Wait briefly to allow UI to update
          await new Promise(r => setTimeout(r, 500))
          
          // Final attempt - try refreshing the token once more
          const { data: lastAttempt } = await supabase.auth.refreshSession()
          if (!lastAttempt?.session?.access_token) {
            throw new Error('Authentication session expired - please log out and log back in')
          }
        }
      }

      // Now proceed with the upload with fresh auth token
      const result = await uploadAndAnalyzeTestReport(
        patientId,
        file,
        testId, // testId optional
        consultationId, // consultationId
        title,
        'General Test' // Default test category
      )

      // Update the UI with the new report
      setUploadedReports(prev => [
        {
          id: result.reportId,
          file_url: result.file_url,
          title: title || file.name,
          file_name: file.name,
          file_type: file.type,
          file_size_bytes: file.size,
          created_at: new Date().toISOString(),
          patient_id: patientId,
          related_test_id: result.testId,
          related_consultation_id: consultationId
        },
        ...prev
      ])

      // Refresh the reports list
      try { await loadReports() } catch {}

      toast({
        title: "Report uploaded and analyzed",
        description: "Your test report has been uploaded and analyzed by AI. Results are now available.",
      })
    } catch (error: any) {
      console.error('Error uploading and analyzing report:', error)
      
      // Show a more helpful error message to the user
      toast({
        title: "Upload failed",
        description: error?.message?.includes('authentication') 
          ? "Your login session has expired. Please refresh the page or log out and log back in."
          : "Failed to upload the file. Please try again.",
        variant: "destructive",
        duration: 7000,
      })
      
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
      <DialogContent className="flex w-[100vw] sm:w-full max-w-none sm:max-w-5xl h-[100dvh] sm:h-[90vh] p-0 rounded-none sm:rounded-3xl overflow-hidden border-0 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] bg-white animate-in fade-in-0 zoom-in-95 duration-300">
        {/* Animated gradient header */}
        <div className="h-1.5 bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-600 animate-gradient-x flex-shrink-0 animate-pulse" />
        
        <ScrollArea className="flex-1 overflow-x-hidden">
        <div className="bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/20 pb-24 sm:pb-10 transition-all duration-500">
          {/* Enhanced Header with smooth animations */}
          <div className="px-4 sm:px-6 pt-4 pb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-4 group">
              <div className="relative">
                <Avatar className="h-10 w-10 sm:h-12 sm:w-12 ring-4 ring-white shadow-xl group-hover:scale-110 transition-all duration-300 drop-shadow-lg">
                <AvatarImage src={provider.avatar || "/placeholder.svg"} />
                  <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-blue-500 to-indigo-600 text-white animate-gradient-x">
                    {provider.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </AvatarFallback>
              </Avatar>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white flex items-center justify-center animate-pulse shadow-md">
                  <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              </div>
              <div className="space-y-1">
                <DialogTitle className="text-lg sm:text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-blue-800 group-hover:from-blue-600 group-hover:to-indigo-700 transition-all duration-300">
                  {provider.name}
                </DialogTitle>
                <DialogDescription className="text-sm sm:text-base text-blue-600 font-medium transform origin-left group-hover:scale-105 transition-all duration-300">
                  {provider.specialty || 'General Medicine'}
                </DialogDescription>
                {provider.email && (
                  <div className="text-sm text-gray-600 flex items-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping absolute inline-flex"></span>
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full relative inline-flex"></span>
                    {provider.email}
                  </div>
                )}
                {provider.location && (
                  <div className="text-sm text-gray-600 flex items-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-ping absolute inline-flex"></span>
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full relative inline-flex"></span>
                    {provider.location}
                  </div>
                )}
              </div>
            </div>
            <Badge 
              variant="outline" 
              className={`capitalize px-4 py-2 text-sm font-semibold shadow-md transition-all duration-300 transform hover:scale-105 ${
                isCompleted 
                  ? "bg-gradient-to-r from-emerald-50 to-emerald-100 text-emerald-700 border-emerald-300 hover:from-emerald-100 hover:to-emerald-200" 
                  : "bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 border-blue-300 hover:from-blue-100 hover:to-blue-200"
              }`}
            >
              <span className={`inline-block mr-1.5 w-2 h-2 rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-blue-500'} ${isCompleted ? '' : 'animate-pulse'}`}></span>
              {isCompleted ? 'Completed' : 'In Progress'}
            </Badge>
          </div>
          
          <Separator className="mx-4 sm:mx-6 h-[1px] bg-gradient-to-r from-transparent via-gray-300 to-transparent flex-shrink-0 animate-in fade-in duration-700" />

          {/* Enhanced Tabs with smooth transitions */}
          <div className="px-4 sm:px-6 pt-3 sm:pt-4 flex-shrink-0">
            <Tabs defaultValue="overview" className="w-full h-full flex flex-col">
              <TabsList className="grid grid-cols-1 sm:grid-cols-4 w-full h-auto bg-gradient-to-r from-gray-50 to-gray-100/70 p-1.5 rounded-xl gap-1.5 shadow-inner animate-in fade-in-50 duration-700">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:scale-[1.02] transition-all duration-300 rounded-lg text-sm py-2.5 hover:bg-white/80 hover:text-blue-700 hover:scale-[1.01] data-[state=active]:text-blue-700 data-[state=active]:font-medium"
                >
                  <Stethoscope className="w-4 h-4 mr-2 transition-transform group-hover:scale-110" />
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="notes" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:scale-[1.02] transition-all duration-300 rounded-lg text-sm py-2.5 hover:bg-white/80 hover:text-indigo-700 hover:scale-[1.01] data-[state=active]:text-indigo-700 data-[state=active]:font-medium"
                >
                  <FileText className="w-4 h-4 mr-2 transition-transform group-hover:scale-110" />
                  Notes
                </TabsTrigger>
                <TabsTrigger 
                  value="reports" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:scale-[1.02] transition-all duration-300 rounded-lg text-sm py-2.5 hover:bg-white/80 hover:text-purple-700 hover:scale-[1.01] data-[state=active]:text-purple-700 data-[state=active]:font-medium"
                >
                  <TestTube className="w-4 h-4 mr-2 transition-transform group-hover:scale-110" />
                  Reports & Tests
                </TabsTrigger>
                <TabsTrigger 
                  value="medicines" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:scale-[1.02] transition-all duration-300 rounded-lg text-sm py-2.5 hover:bg-white/80 hover:text-green-700 hover:scale-[1.01] data-[state=active]:text-green-700 data-[state=active]:font-medium"
                >
                  <Pill className="w-4 h-4 mr-2 transition-transform group-hover:scale-110" />
                  Medicines
                </TabsTrigger>
              </TabsList>
              
              <div>
                <TabsContent value="overview" className="px-2 space-y-4">
                  {/* Consultation Details Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    <Card className="p-4 hover:shadow-lg transition-all duration-300 border-l-4 border-l-blue-500 hover:-translate-y-1 rounded-xl bg-gradient-to-br from-white to-blue-50/30 group">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors duration-300 shadow-sm">
                          <Calendar className="w-4 h-4 text-blue-600 group-hover:text-blue-700 group-hover:scale-110 transition-all duration-300" />
                        </div>
                        <div>
                          <p className="text-xs text-blue-600 font-medium uppercase tracking-wider">Date</p>
                          <p className="text-sm font-semibold text-gray-900 group-hover:text-blue-800 transition-colors">
                            {format(new Date(c.created_at || c.createdAt || c.consultationStart || Date.now()), "MMM dd, yyyy")}
                          </p>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-4 hover:shadow-lg transition-all duration-300 border-l-4 border-l-green-500 hover:-translate-y-1 rounded-xl bg-gradient-to-br from-white to-green-50/30 group">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors duration-300 shadow-sm">
                          <Clock className="w-4 h-4 text-green-600 group-hover:text-green-700 group-hover:scale-110 transition-all duration-300" />
                        </div>
                        <div>
                          <p className="text-xs text-green-600 font-medium uppercase tracking-wider">Duration</p>
                          <p className="text-sm font-semibold text-gray-900 group-hover:text-green-800 transition-colors">
                            {typeof c.durationMinutes === 'number' ? `${c.durationMinutes} min` : '-'}
                          </p>
                        </div>
                      </div>
                    </Card>

                    {/* Type removed from consultation records */}

                    <Card className="p-4 hover:shadow-lg transition-all duration-300 border-l-4 border-l-orange-500 hover:-translate-y-1 rounded-xl bg-gradient-to-br from-white to-orange-50/30 group">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-orange-100 rounded-lg group-hover:bg-orange-200 transition-colors duration-300 shadow-sm">
                          <Stethoscope className="w-4 h-4 text-orange-600 group-hover:text-orange-700 group-hover:scale-110 transition-all duration-300" />
                        </div>
                        <div>
                          <p className="text-xs text-orange-600 font-medium uppercase tracking-wider">Follow-up</p>
                          <p className="text-sm font-semibold text-gray-900 group-hover:text-orange-800 transition-colors">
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
                  <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-blue-50/10 to-indigo-50/20">
                    <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-600 mb-4 flex items-center gap-2.5">
                      <Clock className="w-5 h-5 text-blue-600" />
                      Consultation Timeline
                    </h3>
                    <div className="space-y-5 relative before:absolute before:content-[''] before:left-[6px] before:top-2 before:w-0.5 before:h-[calc(100%-24px)] before:bg-gradient-to-b before:from-blue-300 before:to-green-300 before:opacity-50 ml-1.5">
                      <div className="flex items-start gap-5 group">
                        <div className="w-3 h-3 bg-blue-500 rounded-full shadow-md shadow-blue-200 ring-4 ring-blue-100 group-hover:scale-125 transition-all duration-300 mt-1.5" />
                        <div className="bg-blue-50/50 p-3 rounded-lg hover:bg-blue-50 transition-all duration-300 hover:shadow-sm flex-1">
                          <p className="text-sm font-medium text-blue-800">Consultation Started</p>
                          <p className="text-sm text-blue-600/80">{safeDate(c.consultationStart || c.consultation_start)}</p>
                        </div>
                      </div>
                      {(c.consultationEnd || c.consultation_end) && (
                        <div className="flex items-start gap-5 group">
                          <div className="w-3 h-3 bg-green-500 rounded-full shadow-md shadow-green-200 ring-4 ring-green-100 group-hover:scale-125 transition-all duration-300 mt-1.5" />
                          <div className="bg-green-50/50 p-3 rounded-lg hover:bg-green-50 transition-all duration-300 hover:shadow-sm flex-1">
                            <p className="text-sm font-medium text-green-800">Consultation Ended</p>
                            <p className="text-sm text-green-600/80">{safeDate(c.consultationEnd || c.consultation_end)}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>

                  {/* Vital Signs */}
                  {(c.vitalSigns || c.vital_signs) && typeof (c.vitalSigns || c.vital_signs) === 'object' && Object.keys(c.vitalSigns || c.vital_signs || {}).length > 0 && (
                    <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-red-50/10 to-pink-50/20">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-pink-500 mb-4 flex items-center gap-2.5">
                        <Stethoscope className="w-5 h-5 text-red-600" />
                        Vital Signs
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.entries(c.vitalSigns || c.vital_signs || {}).map(([key, value], index) => (
                          <div 
                            key={key} 
                            className="bg-gradient-to-br from-white to-red-50/30 p-4 rounded-xl text-center shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 hover:bg-red-50/50 border border-red-100/50 group animate-in fade-in-50 slide-in-from-bottom-3"
                            style={{ animationDelay: `${index * 75}ms` }}
                          >
                            <div className="flex flex-col items-center">
                              <p className="text-xs text-red-600 font-medium mb-1 uppercase tracking-wider">
                                {key.replace(/([A-Z])/g, ' $1').trim()}
                              </p>
                              <p className="text-lg font-bold text-gray-900 group-hover:text-red-700 transition-colors">{String(value)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="notes" className="px-2 space-y-4">
                  {/* Medical Notes */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="p-4.5 hover:shadow-md transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-blue-50/10 to-blue-50/20">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-blue-500 mb-3.5 flex items-center gap-2">
                        <div className="p-2 bg-blue-100/80 rounded-lg shadow-sm">
                          <FileText className="w-4 h-4 text-blue-600" />
                        </div>
                        Chief Complaint
                      </h3>
                      <div className="bg-white border border-blue-100 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 hover:border-blue-200">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                          {c.chiefComplaint || c.chief_complaint || 'No chief complaint recorded'}
                        </p>
                      </div>
                    </Card>

                    <Card className="p-4.5 hover:shadow-md transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-green-50/10 to-green-50/20">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-green-700 to-green-500 mb-3.5 flex items-center gap-2">
                        <div className="p-2 bg-green-100/80 rounded-lg shadow-sm">
                          <Stethoscope className="w-4 h-4 text-green-600" />
                        </div>
                        Physical Examination
                      </h3>
                      <div className="bg-white border border-green-100 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 hover:border-green-200">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                          {c.physicalExamination || c.physical_examination || 'No physical examination notes recorded'}
                        </p>
                      </div>
                    </Card>

                    <Card className="p-4.5 hover:shadow-md transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-purple-50/10 to-purple-50/20">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-700 to-purple-500 mb-3.5 flex items-center gap-2">
                        <div className="p-2 bg-purple-100/80 rounded-lg shadow-sm">
                          <FileText className="w-4 h-4 text-purple-600" />
                        </div>
                        History of Present Illness
                      </h3>
                      <div className="bg-white border border-purple-100 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 hover:border-purple-200">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                          {c.historyPresentIllness || c.history_present_illness || 'No history recorded'}
                        </p>
                      </div>
                    </Card>

                    <Card className="p-4.5 hover:shadow-md transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-orange-50/10 to-orange-50/20">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-orange-700 to-orange-500 mb-3.5 flex items-center gap-2">
                        <div className="p-2 bg-orange-100/80 rounded-lg shadow-sm">
                          <FileText className="w-4 h-4 text-orange-600" />
                        </div>
                        Assessment
                      </h3>
                      <div className="bg-white border border-orange-100 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 hover:border-orange-200">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                          {c.assessment || 'No assessment recorded'}
                        </p>
                      </div>
                    </Card>
              </div>

                  {/* Treatment Plan
                  <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-indigo-50/10 to-indigo-50/20">
                    <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 to-indigo-500 mb-3.5 flex items-center gap-2.5">
                      <div className="p-2.5 bg-indigo-100/80 rounded-lg shadow-sm">
                        <Stethoscope className="w-4 h-4 text-indigo-600" />
                      </div>
                      Treatment Plan
                    </h3>
                    <div className="bg-white border border-indigo-100 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 hover:border-indigo-200">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                        {c.plan || 'No treatment plan recorded'}
                      </p>
                    </div>
                  </Card> */}

                  {/* Prescription Notes
                  {typeof (c.prescription || '') === 'string' && (c.prescription || '').trim().length > 0 && (
                    <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-green-50/20 to-emerald-50/30 border-l-[6px] border-l-green-500 animate-in fade-in slide-in-from-right-5 duration-700">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-green-700 to-emerald-500 mb-3.5 flex items-center gap-2.5">
                        <div className="p-2.5 bg-green-100/80 rounded-lg shadow-sm flex items-center justify-center">
                          <Pill className="w-4 h-4 text-green-600" />
                        </div>
                        Prescription Notes
                      </h3>
                      <div className="bg-gradient-to-r from-green-50/80 to-green-50/50 p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 border border-green-100 hover:border-green-200">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                          {c.prescription || ''}
                        </p>
                      </div>
                    </Card>
                  )} */}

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
                    <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-gray-50/10 to-slate-50/20 animate-in fade-in slide-in-from-bottom-5 duration-700">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-gray-800 to-slate-600 mb-3.5 flex items-center gap-2.5">
                        <div className="p-2.5 bg-gray-100 rounded-lg shadow-sm flex items-center justify-center">
                          <FileText className="w-4 h-4 text-gray-600" />
                        </div>
                        Additional Notes
                      </h3>
                      <div className="bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 border border-gray-200 hover:border-gray-300">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                          {c.consultationNotes || c.consultation_notes}
                        </p>
                      </div>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="reports" className="px-2 space-y-4">
                  

                  {/* Assigned Tests with Upload Functionality */}
                  {(Array.isArray(rpcTestsByConsultation[c.id]) && rpcTestsByConsultation[c.id].length > 0) && (
                    <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-blue-50/10 to-indigo-50/10 animate-in fade-in slide-in-from-bottom-5 duration-700">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-600 mb-4 flex items-center gap-2.5">
                        <div className="p-2 bg-blue-100 rounded-lg shadow-sm flex items-center justify-center">
                          <TestTube className="w-4 h-4 text-blue-600" />
                        </div>
                        Assigned Tests
                      </h3>
                    
                  
                  {/* RPC Tests */}
                  {Array.isArray(rpcTestsByConsultation[c.id]) && rpcTestsByConsultation[c.id].length > 0 && (
                        <div className="space-y-3">
                      {rpcTestsByConsultation[c.id].map((t, index) => (
                            <div 
                              key={(t as any).test_id || `${t.consultation_id}-${t.test_code}-${t.test_name}`} 
                              className="bg-gradient-to-r from-blue-50/80 to-indigo-50/50 p-4 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:translate-x-1 border border-blue-100/50 group"
                              style={{ animationDelay: `${index * 100}ms` }}
                            >
                              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2 gap-3 sm:gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <div className="p-1.5 bg-blue-100 rounded-lg shadow-sm group-hover:bg-blue-200 transition-all duration-300">
                                      <TestTube className="w-3.5 h-3.5 text-blue-700 group-hover:scale-110 transition-transform" />
                                    </div>
                                    <p className="font-medium text-blue-900 group-hover:text-blue-700 truncate transition-colors">
                                      {t.test_name || 'Test'}
                                    </p>
                                  </div>
                                  <p className="text-sm text-blue-700/70 ml-7">Test Code: {t.test_code || 'N/A'}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                  <Badge variant="outline" className="bg-white shadow-sm border-blue-200">
                                    {t.test_code || 'TEST'}
                                  </Badge>
                                  <Dialog>
                                    <DialogTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={isLoadingReports}
                                        className="bg-white shadow-sm hover:shadow hover:bg-blue-50/50 hover:border-blue-200 transition-all duration-300 hover:scale-105"
                                      >
                                        <UploadIcon className="w-3 h-3 mr-1.5" />
                                        Upload
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-md">
                                      <DialogTitle>Upload Test Report</DialogTitle>
                                      <DialogDescription>
                                        Upload a test report for {t.test_name || 'Test'}
                                      </DialogDescription>
                                      <div className="mt-4">
                                        <FileUpload
                                          onUpload={handleFileUpload}
                                          testName={t.test_name || 'Test'}
                                          testId={(t as any).test_id}
                                          disabled={isLoadingReports}
                                        />
                                      </div>
                                    </DialogContent>
                                  </Dialog>
                                </div>
                              </div>
                              {t.test_description && (
                                <div className="ml-7 bg-blue-50/70 p-2 rounded-lg border-l-2 border-blue-300">
                                  <p className="text-xs text-blue-700/80 whitespace-pre-wrap">{t.test_description}</p>
                                </div>
                              )}

                              {/* AI Analysis Results */}
                              {t.result_summary && (
                                <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                                  <div className="flex items-start gap-2 mb-2">
                                    <Brain className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                                    <h4 className="text-sm font-medium text-blue-900">AI Analysis</h4>
                                  </div>
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{t.result_summary}</p>

                                  {/* Abnormal Flags */}
                                  {t.abnormal_flags && typeof t.abnormal_flags === 'object' && (
                                    <div className="mt-3 space-y-2">
                                      {t.abnormal_flags.requires_attention && (
                                        <div className="flex items-center gap-2">
                                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                                          <span className="text-sm font-medium text-amber-700">Requires Attention</span>
                                        </div>
                                      )}

                                      {t.abnormal_flags.abnormal_results && Array.isArray(t.abnormal_flags.abnormal_results) && t.abnormal_flags.abnormal_results.length > 0 && (
                                        <div className="space-y-1">
                                          <p className="text-xs font-medium text-gray-700">Abnormal Results:</p>
                                          {t.abnormal_flags.abnormal_results.map((result: any, idx: number) => (
                                            <div key={idx} className="text-xs text-red-600 flex items-center gap-1">
                                              <span className="w-1 h-1 bg-red-500 rounded-full" />
                                              {result.parameter}: {result.value} {result.unit} (Normal: {result.reference_range})
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {t.abnormal_flags.ai_processed && (
                                        <div className="flex items-center gap-1 text-xs text-green-600">
                                          <CheckCircle className="w-3 h-3" />
                                          <span>AI Processed ({t.abnormal_flags.processed_pages || 0} pages)</span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  )}

                  {/* Uploaded Reports */}
                  <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-purple-50/10 to-pink-50/10 animate-in fade-in-50 duration-700">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-700 to-pink-600 flex items-center gap-2.5">
                        <div className="p-2 bg-purple-100/80 rounded-lg shadow-sm flex items-center justify-center">
                          <Download className="w-4 h-4 text-purple-600" />
                        </div>
                        Uploaded Test Reports
                      </h3>
                      {(isLoadingReports || isLoadingDetails) && (
                        <div className="flex items-center gap-2 text-sm text-purple-500 bg-purple-50 px-3 py-1.5 rounded-full shadow-sm animate-pulse">
                          <div className="w-4 h-4 border-2 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
                          Loading...
                        </div>
                      )}
                    </div>
                    
                    {uploadedReports.length > 0 ? (
                      <div className="space-y-3">
                        {uploadedReports.map((report, index) => (
                          <div 
                            key={report.id} 
                            className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-purple-50/80 to-pink-50/50 p-4 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 border border-purple-100/50 group animate-in fade-in-50 slide-in-from-right-3"
                            style={{ animationDelay: `${index * 100}ms` }}
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="p-2.5 bg-purple-100 rounded-lg shadow-sm group-hover:bg-purple-200 transition-all duration-300">
                                <FileText className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-purple-900 group-hover:text-purple-700 truncate transition-colors">
                                  {report.title || report.file_name || 'Report'}
                                </p>
                                <p className="text-sm text-purple-700/70">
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
                                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700 shadow-sm hover:shadow transition-all duration-300 hover:scale-105"
                              >
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(report.file_url, '_blank')}
                                className="bg-white shadow-sm hover:shadow hover:bg-purple-50/50 hover:border-purple-200 transition-all duration-300"
                              >
                                <Download className="w-3 h-3 mr-1.5" />
                                Download
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteReport(report.id)}
                                className="bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-sm hover:shadow"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 bg-white/50 rounded-xl border border-purple-100/50">
                        <div className="w-16 h-16 bg-gradient-to-br from-purple-50 to-pink-50 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
                          <UploadIcon className="w-8 h-8 text-purple-400" />
                        </div>
                        <h4 className="text-base font-medium text-purple-800 mb-2">No reports uploaded yet</h4>
                        <p className="text-sm text-purple-600/80">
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
                    <Card className="p-5 hover:shadow-lg transition-all duration-500 rounded-xl bg-gradient-to-br from-white via-green-50/10 to-emerald-50/20 animate-in fade-in slide-in-from-bottom-5 duration-700">
                      <h3 className="text-base font-semibold text-transparent bg-clip-text bg-gradient-to-r from-green-700 to-emerald-600 mb-4 flex items-center gap-2.5">
                        <div className="p-2.5 bg-green-100/80 rounded-lg shadow-sm flex items-center justify-center">
                          <Pill className="w-4 h-4 text-green-600" />
                        </div>
                        Prescribed Medicines
                      </h3>
                      <div className="space-y-3">
                        {(() => {
                          const combined = Array.isArray(medicationsByConsultation[c.id]) ? medicationsByConsultation[c.id] : []
                          if (combined.length === 0) {
                            return (
                              <div className="text-center py-8 bg-white/50 rounded-xl border border-green-100/50">
                                <div className="w-16 h-16 bg-gradient-to-br from-green-50 to-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
                                  <Pill className="w-8 h-8 text-green-400" />
                                </div>
                                <h4 className="text-base font-medium text-green-800 mb-2">No medicines prescribed</h4>
                                <p className="text-sm text-green-600/80">
                                  No medications were recorded for this consultation
                                </p>
                              </div>
                            )
                          }
                          return combined.map((m: any, idx: number) => (
                            <div 
                              key={`${m.id || m.medicationName || idx}`} 
                              className="flex items-center justify-between bg-gradient-to-r from-green-50/80 to-emerald-50/50 p-4 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 border border-green-100/50 group"
                              style={{ animationDelay: `${idx * 100}ms` }}
                            >
                              <div className="flex-1 min-w-0 flex items-start gap-3">
                                <div className="p-2 bg-green-100 rounded-lg shadow-sm group-hover:bg-green-200 transition-all duration-300 mt-0.5">
                                  <Pill className="w-4 h-4 text-green-700 group-hover:scale-110 transition-transform" />
                                </div>
                                <div>
                                  <p className="font-medium text-green-900 group-hover:text-green-700 transition-colors">{m.medicationName || m.medication_name || 'Medication'}</p>
                                  {(m.dosage || m.frequency) && (
                                    <p className="text-sm text-green-700/70">
                                      {m.dosage ? `Dosage: ${m.dosage}` : ''}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {(m.frequency || m.dosage) && (
                                <Badge variant="outline" className="bg-white shadow-sm border-green-200 px-3 py-1.5">{m.frequency || m.dosage}</Badge>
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


