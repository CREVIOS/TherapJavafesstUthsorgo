"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Video,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Star,
  Download,
  MessageSquare,
  Pill,
  TestTube,
  Plus,
  Eye,
  AlertTriangle,
} from "lucide-react"
import { format } from "date-fns"
import AppointmentQR from "@/components/ui/qr-code"
import { useAuth } from "@/contexts/auth-context"
import { apiGet } from "@/lib/api"

type UpcomingConsultationVM = {
  id: string
  doctor: { name: string; specialty?: string; avatar?: string }
  date: string
  time: string
  type: "video" | "phone" | "chat" | "emergency" | "in-person" | "audio" | "person"
  status: string
  reason?: string
  meetingLink?: string
  notes?: string
  channel?: string
}

const upcomingConsultations: UpcomingConsultationVM[] = []

const pastConsultations = [
  {
    id: "cons_003",
    doctor: {
      name: "Dr. Sarah Johnson",
      specialty: "Cardiologist",
      avatar: "/placeholder.svg?height=60&width=60",
      rating: 5,
    },
    date: "2024-01-10",
    time: "3:00 PM",
    type: "video",
    status: "completed",
    reason: "Chest pain consultation",
    diagnosis: "Mild anxiety-related chest discomfort",
    prescriptions: [
      { name: "Lisinopril", dosage: "10mg", frequency: "Once daily" },
      { name: "Aspirin", dosage: "81mg", frequency: "Once daily" },
    ],
    labOrders: [
      { name: "ECG", status: "completed" },
      { name: "Chest X-ray", status: "completed" },
    ],
    followUp: "2024-01-15",
    consultationFee: 1500,
    duration: "30 minutes",
    summary:
      "Patient presented with chest pain. After examination and tests, diagnosed with anxiety-related symptoms. Prescribed medications and lifestyle changes recommended.",
  },
  {
    id: "cons_004",
    doctor: {
      name: "Dr. Fatima Khan",
      specialty: "Pulmonologist",
      avatar: "/placeholder.svg?height=60&width=60",
      rating: 4,
    },
    date: "2024-01-05",
    time: "11:00 AM",
    type: "in-person",
    status: "completed",
    reason: "Breathing difficulties",
    diagnosis: "Mild asthma",
    prescriptions: [{ name: "Albuterol Inhaler", dosage: "2 puffs", frequency: "As needed" }],
    labOrders: [{ name: "Pulmonary Function Test", status: "completed" }],
    followUp: "2024-02-05",
    consultationFee: 1300,
    duration: "45 minutes",
    summary:
      "Patient complained of shortness of breath. Pulmonary function tests revealed mild asthma. Prescribed inhaler and breathing exercises.",
  },
]

export function PatientConsultations() {
  const { state } = useAuth()
  const router = useRouter()
  const [selectedConsultation, setSelectedConsultation] = useState<any>(null)
  const [feedback, setFeedback] = useState("")
  const [rating, setRating] = useState(0)
  const [upcoming, setUpcoming] = useState<UpcomingConsultationVM[]>(upcomingConsultations)
  const [providerMap, setProviderMap] = useState<Record<string, { name: string; specialty?: string }>>({})

  useEffect(() => {
    const load = async () => {
      if (!state.user?.id) return
      try {
        const appts = await apiGet<any[]>(`/appointments/patient/${state.user.id}/upcoming`)
        const uniqueProviderIds = Array.from(new Set((appts || []).map((a) => a.providerId).filter(Boolean)))
        const entries = await Promise.all(
          uniqueProviderIds.map(async (pid: string) => {
            try {
              const p = await apiGet<any>(`/providers/${pid}`)
              return [pid, { name: p?.name || "Provider", specialty: p?.specialization }] as const
            } catch {
              return [pid, { name: "Provider", specialty: undefined }] as const
            }
          })
        )
        const map: Record<string, { name: string; specialty?: string }> = {}
        for (const [k, v] of entries) map[k] = v
        setProviderMap(map)

        const mapped: UpcomingConsultationVM[] = (appts || []).map((a) => {
          const typeRaw = (a.consultationType || a.consultation_type || "VIDEO").toString().toUpperCase()
          const mappedType =
            typeRaw === "VIDEO" ? "video" :
            typeRaw === "AUDIO" ? "phone" :
            typeRaw === "CHAT" ? "chat" :
            typeRaw === "EMERGENCY" ? "emergency" :
            "in-person"
          return {
            id: String(a.id),
            doctor: { name: map[a.providerId || a.provider_id]?.name || "Provider", specialty: map[a.providerId || a.provider_id]?.specialty },
            date: a.appointmentDate || a.appointment_date,
            time: a.startTime || a.start_time,
            type: mappedType,
            status: (a.status || "SCHEDULED").toString().toLowerCase(),
            channel: a.videoRoom || a.video_room,
          }
        })
        setUpcoming(mapped)
      } catch {}
    }
    load()
  }, [state.user?.id])

  const handleJoinConsultation = (channelId: string | undefined) => {
    if (!channelId) return
    router.push(`/consultation/${channelId}`)
  }

  const handleDownloadReport = (consultationId: string) => {
    // Handle report download
    console.log(`Downloading report for ${consultationId}`)
  }

  const handleSubmitFeedback = () => {
    // Handle feedback submission
    console.log("Feedback:", feedback, "Rating:", rating)
    setFeedback("")
    setRating(0)
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Consultations</h1>
          <p className="text-gray-600 mt-1">Manage your consultations and view medical reports</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          Book Consultation
        </Button>
      </div>

      {/* <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="history">Consultation History</TabsTrigger>
        </TabsList> */}

 

        {/* <TabsContent value="history" className="space-y-6"> */}
          <div className="space-y-4">
            {pastConsultations.map((consultation) => (
              <Card key={consultation.id} className="shadow-lg border-0">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={consultation.doctor.avatar || "/placeholder.svg"} />
                      <AvatarFallback>
                        {consultation.doctor.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-lg">{consultation.doctor.name}</h3>
                          <p className="text-sm text-gray-600">{consultation.doctor.specialty}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < consultation.doctor.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                          <Badge variant="outline">Completed</Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 text-sm">
                        <div>
                          <p className="text-gray-500">Date</p>
                          <p className="font-medium">{format(new Date(consultation.date), "MMM dd, yyyy")}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Duration</p>
                          <p className="font-medium">{consultation.duration}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Fee</p>
                          <p className="font-medium">৳{consultation.consultationFee}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Follow-up</p>
                          <p className="font-medium">{format(new Date(consultation.followUp), "MMM dd, yyyy")}</p>
                        </div>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-4 mb-4">
                        <h4 className="font-semibold mb-2">Diagnosis & Summary</h4>
                        <p className="text-sm text-gray-700 mb-2">
                          <strong>Diagnosis:</strong> {consultation.diagnosis}
                        </p>
                        <p className="text-sm text-gray-700">{consultation.summary}</p>
                      </div>
                      {consultation.prescriptions.length > 0 && (
                        <div className="mb-4">
                          <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <Pill className="w-4 h-4 text-green-600" />
                            Prescriptions
                          </h4>
                          <div className="space-y-2">
                            {consultation.prescriptions.map((prescription, index) => (
                              <div key={index} className="flex items-center justify-between bg-green-50 p-2 rounded">
                                <span className="text-sm">
                                  {prescription.name} - {prescription.dosage}
                                </span>
                                <Badge variant="outline">{prescription.frequency}</Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {consultation.labOrders.length > 0 && (
                        <div className="mb-4">
                          <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <TestTube className="w-4 h-4 text-blue-600" />
                            Lab Orders
                          </h4>
                          <div className="space-y-2">
                            {consultation.labOrders.map((lab, index) => (
                              <div key={index} className="flex items-center justify-between bg-blue-50 p-2 rounded">
                                <span className="text-sm">{lab.name}</span>
                                <Badge variant={lab.status === "completed" ? "default" : "secondary"}>
                                  {lab.status}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" onClick={() => setSelectedConsultation(consultation)}>
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Consultation Details</DialogTitle>
                                <DialogDescription>
                                  Complete consultation report and medical information
                                </DialogDescription>
                              </DialogHeader>
                              {selectedConsultation && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Doctor</Label>
                                      <p className="font-medium">{selectedConsultation.doctor.name}</p>
                                    </div>
                                    <div>
                                      <Label>Date & Time</Label>
                                      <p className="font-medium">
                                        {format(new Date(selectedConsultation.date), "PPP")} at{" "}
                                        {selectedConsultation.time}
                                      </p>
                                    </div>
                                  </div>
                                  <div>
                                    <Label>Reason for Visit</Label>
                                    <p className="font-medium">{selectedConsultation.reason}</p>
                                  </div>
                                  <div>
                                    <Label>Diagnosis</Label>
                                    <p className="font-medium">{selectedConsultation.diagnosis}</p>
                                  </div>
                                  <div>
                                    <Label>Summary</Label>
                                    <p className="text-sm text-gray-700">{selectedConsultation.summary}</p>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                          <Button variant="outline" onClick={() => handleDownloadReport(consultation.id)}>
                            <Download className="w-4 h-4 mr-2" />
                            Download Report
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline">
                                <Star className="w-4 h-4 mr-2" />
                                Rate & Review
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Rate Your Experience</DialogTitle>
                                <DialogDescription>
                                  Help us improve by rating your consultation with {consultation.doctor.name}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label>Rating</Label>
                                  <div className="flex gap-1 mt-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <Star
                                        key={star}
                                        className={`w-6 h-6 cursor-pointer ${
                                          star <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                                        }`}
                                        onClick={() => setRating(star)}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <Label htmlFor="feedback">Feedback (Optional)</Label>
                                  <Textarea
                                    id="feedback"
                                    placeholder="Share your experience..."
                                    value={feedback}
                                    onChange={(e) => setFeedback(e.target.value)}
                                  />
                                </div>
                                <Button
                                  onClick={handleSubmitFeedback}
                                  disabled={rating === 0}
                                  className="w-full bg-green-600 hover:bg-green-700"
                                >
                                  Submit Review
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                        <AppointmentQR
                          id={consultation.id}
                          doctor={consultation.doctor.name}
                          specialty={consultation.doctor.specialty}
                          date={format(new Date(consultation.date), "MMM dd, yyyy")}
                          time={consultation.time}
                          type={consultation.type as any}
                          status={consultation.status}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        {/* </TabsContent>
      </Tabs> */}
    </div>
  )
}
