"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Paperclip, Upload } from "lucide-react"

interface SymptomInputPanelProps {
  symptoms: string
  onSymptomsChange: (symptoms: string) => void
  onStartAnalysis: () => void
  canStartAnalysis?: boolean
  selectedPatient?: any
  onAttachAndAnalyze?: (files: File[], text: string) => Promise<void>
}

export function SymptomInputPanel({ symptoms, onSymptomsChange, onStartAnalysis, canStartAnalysis = false, selectedPatient, onAttachAndAnalyze }: SymptomInputPanelProps) {
  const [activeTab, setActiveTab] = useState("text")
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)

  const quickSymptoms = [
    "Headache",
    "Fever",
    "Nausea",
    "Fatigue",
    "Dizziness",
    "Chest Pain",
    "Shortness of Breath",
    "Abdominal Pain",
    "Joint Pain",
    "Muscle Aches",
    "Cough",
    "Sore Throat",
  ]

  const handleQuickSymptom = (symptom: string) => {
    const currentSymptoms = symptoms.trim()
    const newSymptoms = currentSymptoms ? `${currentSymptoms}, ${symptom.toLowerCase()}` : symptom.toLowerCase()
    onSymptomsChange(newSymptoms)
  }

  const onChooseFiles = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const list = ev.target.files
    if (!list) return
    setFiles(Array.from(list))
  }

  const onAnalyze = async () => {
    if (!onAttachAndAnalyze) return onStartAnalysis()
    if (!files.length && !symptoms.trim()) return
    setUploading(true)
    try {
      await onAttachAndAnalyze(files, symptoms)
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Describe Symptoms</CardTitle>
        <CardDescription>Multiple input methods available</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="text">Text</TabsTrigger>
            <TabsTrigger value="image">Image</TabsTrigger>
          </TabsList>

          <TabsContent value="text" className="space-y-4">
            <Textarea
              placeholder="Describe symptoms in detail... (e.g., 'I have been experiencing severe headaches for the past 3 days, accompanied by nausea and sensitivity to light')"
              className="min-h-[200px] resize-none"
              value={symptoms}
              onChange={(e) => onSymptomsChange(e.target.value)}
            />

            <div className="space-y-2">
              <p className="text-sm font-medium">Quick symptom tags:</p>
              <div className="flex flex-wrap gap-2">
                {quickSymptoms.map((symptom) => (
                  <Badge
                    key={symptom}
                    variant="outline"
                    className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                    onClick={() => handleQuickSymptom(symptom)}
                  >
                    {symptom}
                  </Badge>
                ))}
              </div>
            </div>
          </TabsContent>

          

          <TabsContent value="image" className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center space-y-4">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div>
                <p className="font-medium">Upload medical images or photos</p>
                <p className="text-sm text-muted-foreground">Supported formats: JPG, PNG, PDF (Max 10MB)</p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <input type="file" multiple accept="image/*,.pdf" onChange={onChooseFiles} className="hidden" id="symptom-files" />
                <Button variant="outline" onClick={() => document.getElementById("symptom-files")?.click()}>
                  <Paperclip className="w-4 h-4 mr-2" /> Choose Files
                </Button>
                {files.length > 0 && <span className="text-xs text-muted-foreground">{files.length} selected</span>}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="pt-4 border-t">
          <Button 
            className="w-full" 
            onClick={onAnalyze} 
            disabled={!canStartAnalysis || uploading}
          >
            {uploading ? "Analyzing..." : selectedPatient ? "Analyze (Text + Images)" : "Select Patient First"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
