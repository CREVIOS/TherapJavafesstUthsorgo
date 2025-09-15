"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  User,
  Phone,
  Mail,
  Heart,
  Activity,
  Thermometer,
  ChevronDown,
  AlertTriangle,
  Shield,
  Users,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { apiGet } from "@/lib/api"

interface PatientInfoPanelProps { language: "en" | "bn" }

export function PatientInfoPanel({ language }: PatientInfoPanelProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const params = useSearchParams()
  const patientId = params.get("patientId") || ""

  const [patient, setPatient] = useState<any | null>(null)
  const [vitals, setVitals] = useState<any[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      if (!patientId) return
      setLoading(true)
      try {
        const profile = await apiGet<any>(`/users/${patientId}`)
        const recentVitals = await apiGet<any[]>(`/patients/${patientId}/metrics/recent`)
        const meds = await apiGet<any[]>(`/patients/${patientId}/medications/active`)
        setPatient(profile)
        setVitals(recentVitals || [])
        setHistory((meds || []).map((m) => `${m.medicationName} (${m.dosage})`))
      } catch {
        setPatient(null)
        setVitals([])
        setHistory([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [patientId])

  const getRiskBadge = (level: string) => {
    switch (level) {
      case "high":
        return <Badge variant="destructive">High Risk</Badge>
      case "medium":
        return <Badge className="bg-yellow-100 text-yellow-800">Medium Risk</Badge>
      case "low":
        return <Badge className="bg-green-100 text-green-800">Low Risk</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center justify-between">
          <span>{language === "bn" ? "রোগীর তথ্য" : "Patient Information"}</span>
          {getRiskBadge("medium")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Basic Info */}
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
            <User className="w-10 h-10 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-semibold">{patient?.name || patient?.email || ""}</h3>
            <p className="text-muted-foreground">{patient?.age ? `${patient.age} years` : ""} {patient?.gender ? `• ${patient.gender}` : ""}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {patient?.phone || ""}
              </div>
              <div className="flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {patient?.email || ""}
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Vital Signs */}
        <div>
          <h4 className="font-medium mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4" />
            {language === "bn" ? "জীবনী শক্তির লক্ষণ" : "Current Vital Signs"}
          </h4>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <Heart className="w-5 h-5 text-red-600 mx-auto mb-1" />
              <div className="text-lg font-semibold text-red-600">{vitals[0]?.heartRate ?? "-"}</div>
              <div className="text-xs text-muted-foreground">BPM</div>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <Activity className="w-5 h-5 text-blue-600 mx-auto mb-1" />
              <div className="text-lg font-semibold text-blue-600">{vitals[0]?.bloodPressure ?? "-"}</div>
              <div className="text-xs text-muted-foreground">mmHg</div>
            </div>
            <div className="text-center p-3 bg-orange-50 rounded-lg">
              <Thermometer className="w-5 h-5 text-orange-600 mx-auto mb-1" />
              <div className="text-lg font-semibold text-orange-600">{vitals[0]?.temperature ?? "-"}°F</div>
              <div className="text-xs text-muted-foreground">Temp</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <Activity className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <div className="text-lg font-semibold text-green-600">{vitals[0]?.oxygenSat ?? "-"}%</div>
              <div className="text-xs text-muted-foreground">SpO2</div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">{loading ? "Loading..." : ""}</p>
        </div>

        <Separator />

        {/* Medical History */}
        <Collapsible open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between p-0 h-auto">
              <span className="font-medium">{language === "bn" ? "চিকিৎসা ইতিহাস" : "Medical History"}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${isHistoryOpen ? "rotate-180" : ""}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-2 mt-3">
            {history.map((condition, index) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                <AlertTriangle className="w-4 h-4 text-yellow-600" />
                <span className="text-sm">{condition}</span>
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>

        <Separator />

        {/* Emergency Contact & Insurance - shown only if data is available */}
        {(patient?.emergencyContact || patient?.insurance) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {patient?.emergencyContact && (
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  {language === "bn" ? "জরুরি যোগাযোগ" : "Emergency Contact"}
                </h4>
                <div className="text-sm space-y-1">
                  <p className="font-medium">
                    {patient.emergencyContact.name || patient.emergencyContact.nameEn || ""}
                  </p>
                  {patient.emergencyContact.relation && (
                    <p className="text-muted-foreground">{patient.emergencyContact.relation}</p>
                  )}
                  {patient.emergencyContact.phone && (
                    <p className="text-muted-foreground">{patient.emergencyContact.phone}</p>
                  )}
                </div>
              </div>
            )}
            {patient?.insurance && (
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  {language === "bn" ? "বীমা তথ্য" : "Insurance"}
                </h4>
                <div className="text-sm space-y-1">
                  {patient.insurance.provider && <p className="font-medium">{patient.insurance.provider}</p>}
                  <div className="flex items-center gap-2">
                    {patient.insurance.status && (
                      <Badge className="bg-green-100 text-green-800">{patient.insurance.status}</Badge>
                    )}
                    {patient.insurance.coverage && (
                      <span className="text-muted-foreground">{patient.insurance.coverage} coverage</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
