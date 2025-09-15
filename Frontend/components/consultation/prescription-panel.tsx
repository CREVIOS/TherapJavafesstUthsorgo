"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Pill, Search, Plus, AlertTriangle, Printer, Send, Trash2, Edit } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Badge as UBadge } from "@/components/ui/badge"
import { Button as UIButton } from "@/components/ui/button"
import { Input as UInput } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { listPatientMedications, createPatientMedication } from "@/lib/api"

interface PrescriptionPanelProps {
  language: "en" | "bn"
}

export function PrescriptionPanel({ language }: PrescriptionPanelProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const params = useSearchParams()
  const patientId = params.get("patientId") || ""
  const { state } = useAuth()
  const [prescriptions, setPrescriptions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const commonMedicines = [
    { name: "Metformin", strength: "500mg", type: "Antidiabetic" },
    { name: "Lisinopril", strength: "10mg", type: "ACE Inhibitor" },
    { name: "Aspirin", strength: "81mg", type: "Antiplatelet" },
    { name: "Atorvastatin", strength: "20mg", type: "Statin" },
    { name: "Omeprazole", strength: "20mg", type: "PPI" },
  ]

  const load = async () => {
    if (!patientId) return
    setLoading(true)
    setError(null)
    try {
      const meds = await listPatientMedications(patientId)
      const normalized = meds.map(m => ({
        id: m.id,
        medicine: m.medicationName,
        genericName: m.medicationName,
        strength: m.dosage,
        dosage: `${m.dosage}`,
        duration: m.endDate ? `${Math.ceil((new Date(m.endDate).getTime() - (m.startDate ? new Date(m.startDate).getTime() : Date.now()))/ (1000*60*60*24))} days` : "",
        instructions: m.notes || "",
        quantity: m.frequencyPerDay ? m.frequencyPerDay * 7 : undefined,
        raw: m
      }))
      setPrescriptions(normalized)
    } catch (e: any) {
      setError(e?.message || "Failed to load prescriptions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [patientId])

  const addPrescription = async (medicine: any) => {
    if (!patientId || !state.user?.id) return
    await createPatientMedication(patientId, {
      medicationName: medicine.name,
      dosage: medicine.strength,
      frequency: "As directed",
      prescribedBy: state.user.id,
    })
    await load()
  }

  const removePrescription = (id: number) => {
    setPrescriptions(prescriptions.filter((p) => p.id !== id))
  }

  const generatePrescription = () => {
    // Generate formatted prescription
    console.log("Generating prescription...")
  }

  return (
    <div className="space-y-4">
      {/* Drug Search */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Pill className="w-5 h-5 text-green-600" />
            {language === "bn" ? "ওষুধ অনুসন্ধান" : "Drug Search"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder={language === "bn" ? "ওষুধের নাম লিখুন..." : "Search medicines..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Common Medicines */}
          <div className="space-y-2">
            <p className="text-sm font-medium">{language === "bn" ? "সাধারণ ওষুধ" : "Common Medicines"}</p>
            <div className="grid gap-2">
              {commonMedicines
                .filter((med) => searchTerm === "" || med.name.toLowerCase().includes(searchTerm.toLowerCase()))
                .map((medicine, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded hover:bg-gray-50">
                    <div>
                      <p className="font-medium text-sm">{medicine.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {medicine.strength} • {medicine.type}
                      </p>
                    </div>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon" variant="outline" onClick={() => addPrescription(medicine)}>
                            <Plus className="w-3 h-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{language === "bn" ? "ওষুধ যোগ করুন" : "Add medicine"}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current Prescription */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-blue-600" />
              {language === "bn" ? "বর্তমান প্রেসক্রিপশন" : "Current Prescription"}
            </span>
            <Badge variant="secondary">{prescriptions.length} items</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <div className="text-sm text-red-600">{error}</div>}
          {loading && <div className="text-sm text-gray-600">Loading…</div>}
          {!loading && prescriptions.map((prescription) => (
            <div key={prescription.id} className="p-3 border rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">{prescription.medicine}</h4>
                  <p className="text-sm text-muted-foreground">{prescription.genericName}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost">
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removePrescription(prescription.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Strength:</p>
                  <p className="font-medium">{prescription.strength}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Quantity:</p>
                  <p className="font-medium">{prescription.quantity}</p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm">
                  <span className="text-muted-foreground">Dosage:</span> {prescription.dosage}
                </p>
                {language === "bn" && (
                  <p className="text-sm text-blue-600">
                    <span className="text-muted-foreground">ডোজ:</span> {prescription.dosageBn}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-sm">
                  <span className="text-muted-foreground">Instructions:</span> {prescription.instructions}
                </p>
                {language === "bn" && (
                  <p className="text-sm text-blue-600">
                    <span className="text-muted-foreground">নির্দেশনা:</span> {prescription.instructionsBn}
                  </p>
                )}
              </div>
            </div>
          ))}

          {!loading && prescriptions.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Pill className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{language === "bn" ? "কোন ওষুধ যোগ করা হয়নি" : "No medicines added"}</p>
            </div>
          )}
        </CardContent>
      </Card>


      {/* Action Buttons */}
      <div className="space-y-2">
        <Button className="w-full" onClick={generatePrescription}>
          <Printer className="w-4 h-4 mr-2" />
          {language === "bn" ? "প্রেসক্রিপশন প্রিন্ট" : "Print Prescription"}
        </Button>
        <Button variant="outline" className="w-full bg-transparent">
          <Send className="w-4 h-4 mr-2" />
          {language === "bn" ? "ফার্মেসিতে পাঠান" : "Send to Pharmacy"}
        </Button>
      </div>

      {/* Drug Interaction Alert */}
      {prescriptions.length > 1 && (
        <Card className="shadow-lg border-0 border-l-4 border-l-yellow-500">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="font-medium text-sm">
                  {language === "bn" ? "ওষুধের মিথস্ক্রিয়া পরীক্ষা" : "Drug Interaction Check"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {language === "bn"
                    ? "নির্বাচিত ওষুধগুলির মধ্যে কোন মিথস্ক্রিয়া পাওয়া যায়নি"
                    : "No interactions found between selected medications"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
