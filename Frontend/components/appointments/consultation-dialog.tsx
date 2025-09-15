"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import {
  User,
  Phone,
  Mail,
  Calendar,
  Activity,
  Heart,
  Thermometer,
  Weight,
  Video,
  MapPin,
  AlertTriangle,
} from "lucide-react"

interface ConsultationDialogProps {
  appointment: any
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ConsultationDialog({ appointment, open, onOpenChange }: ConsultationDialogProps) {
  const [isStarting, setIsStarting] = useState(false)
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({})
  const router = useRouter()

  if (!appointment) return null

  const preConsultationChecklist = [
    { id: "patient-info", label: "Review patient information and medical history" },
    { id: "vitals", label: "Check latest vital signs and measurements" },
    { id: "medications", label: "Review current medications and allergies" },
    { id: "chief-complaint", label: "Understand chief complaint and symptoms" },
    { id: "equipment", label: "Ensure consultation equipment is ready" },
  ]

  const handleChecklistChange = (id: string, checked: boolean) => {
    setCheckedItems((prev) => ({ ...prev, [id]: checked }))
  }

  const allItemsChecked = preConsultationChecklist.every((item) => checkedItems[item.id])

  const handleStartConsultation = async () => {
    setIsStarting(true)

    // Simulate loading
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Navigate to consultation page with patient context
    router.push(`/consultation?patientId=${appointment.patientId}&appointmentId=${appointment.id}`)

    setIsStarting(false)
    onOpenChange(false)
  }

  const getConsultationIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="w-4 h-4 text-blue-600" />
      case "phone":
        return <Phone className="w-4 h-4 text-green-600" />
      case "in-person":
        return <MapPin className="w-4 h-4 text-purple-600" />
      default:
        return <User className="w-4 h-4" />
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            Start Consultation
          </DialogTitle>
          <DialogDescription>Review patient information and start the consultation session</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Patient Overview */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">{appointment.patientName}</h3>
                  <Badge variant="outline">Age: {appointment.patientAge}</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    {appointment.patientEmail}
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    {appointment.patientPhone}
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {appointment.date} at {appointment.time}
                  </div>
                  <div className="flex items-center gap-2">
                    {getConsultationIcon(appointment.consultationType)}
                    <span className="capitalize">{appointment.consultationType} consultation</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Appointment Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Appointment Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Type:</span>
                  <Badge variant="outline">{appointment.type}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration:</span>
                  <span className="font-medium">{appointment.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <Badge className="bg-green-100 text-green-800">Confirmed</Badge>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Chief Complaint</h4>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-yellow-800">{appointment.chiefComplaint}</p>
                    <p className="text-sm text-yellow-700 mt-1">{appointment.notes}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Vital Signs */}
          {appointment.vitals && (
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-900">Latest Vital Signs</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white border rounded-lg p-3 text-center">
                  <Activity className="w-5 h-5 text-red-500 mx-auto mb-1" />
                  <div className="text-sm font-medium">{appointment.vitals.bloodPressure}</div>
                  <div className="text-xs text-gray-500">Blood Pressure</div>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center">
                  <Heart className="w-5 h-5 text-pink-500 mx-auto mb-1" />
                  <div className="text-sm font-medium">{appointment.vitals.heartRate}</div>
                  <div className="text-xs text-gray-500">Heart Rate</div>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center">
                  <Thermometer className="w-5 h-5 text-orange-500 mx-auto mb-1" />
                  <div className="text-sm font-medium">{appointment.vitals.temperature}</div>
                  <div className="text-xs text-gray-500">Temperature</div>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center">
                  <Weight className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                  <div className="text-sm font-medium">{appointment.vitals.weight}</div>
                  <div className="text-xs text-gray-500">Weight</div>
                </div>
              </div>
            </div>
          )}

          <Separator />

          {/* Pre-Consultation Checklist */}
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900">Pre-Consultation Checklist</h4>
            <div className="space-y-3">
              {preConsultationChecklist.map((item) => (
                <div key={item.id} className="flex items-center space-x-3">
                  <Checkbox
                    id={item.id}
                    checked={checkedItems[item.id] || false}
                    onCheckedChange={(checked) => handleChecklistChange(item.id, checked as boolean)}
                  />
                  <label
                    htmlFor={item.id}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {item.label}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleStartConsultation}
            disabled={!allItemsChecked || isStarting}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isStarting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Starting...
              </>
            ) : (
              <>
                <Video className="w-4 h-4 mr-2" />
                Start Consultation
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
