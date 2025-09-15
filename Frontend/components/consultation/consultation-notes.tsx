"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Mic, MicOff, Save, FileText, Clock, Brain, LayoutTemplateIcon as Template, History } from "lucide-react"

interface ConsultationNotesProps {
  language: "en" | "bn"
  value?: string
  onChange?: (value: string) => void
}

export function ConsultationNotes({ language, value, onChange }: ConsultationNotesProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [notes, setNotes] = useState(value ?? "")
  const [selectedTemplate, setSelectedTemplate] = useState("")
  const [autoSaveStatus, setAutoSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const templates = {
    soap: {
      name: language === "bn" ? "SOAP নোট" : "SOAP Note",
      structure:
        language === "bn"
          ? "উপসর্গ (S):\n\nবস্তুনিষ্ঠ (O):\n\nমূল্যায়ন (A):\n\nপরিকল্পনা (P):\n"
          : "Subjective (S):\n\nObjective (O):\n\nAssessment (A):\n\nPlan (P):\n",
    },
    followup: {
      name: language === "bn" ? "ফলো-আপ" : "Follow-up",
      structure:
        language === "bn"
          ? "বর্তমান অবস্থা:\n\nওষুধের প্রতিক্রিয়া:\n\nনতুন উপসর্গ:\n\nপরবর্তী পদক্ষেপ:\n"
          : "Current Status:\n\nMedication Response:\n\nNew Symptoms:\n\nNext Steps:\n",
    },
    initial: {
      name: language === "bn" ? "প্রাথমিক পরামর্শ" : "Initial Consultation",
      structure:
        language === "bn"
          ? "প্রধান অভিযোগ:\n\nবর্তমান অসুস্থতার ইতিহাস:\n\nঅতীত চিকিৎসা ইতিহাস:\n\nপারিবারিক ইতিহাস:\n\nশারীরিক পরীক্ষা:\n\nপ্রাথমিক রোগ নির্ণয়:\n\nচিকিৎসা পরিকল্পনা:\n"
          : "Chief Complaint:\n\nHistory of Present Illness:\n\nPast Medical History:\n\nFamily History:\n\nPhysical Examination:\n\nPreliminary Diagnosis:\n\nTreatment Plan:\n",
    },
  }

  const previousConsultations = [
    {
      date: "2024-01-10",
      summary:
        language === "bn"
          ? "ডায়াবেটিস নিয়ন্ত্রণ পর্যালোচনা, মেটফরমিন ডোজ বৃদ্ধি"
          : "Diabetes control review, increased Metformin dose",
    },
    {
      date: "2023-12-15",
      summary:
        language === "bn"
          ? "প্রাথমিক ডায়াবেটিস নির্ণয়, জীবনযাত্রার পরিবর্তনের পরামর্শ"
          : "Initial diabetes diagnosis, lifestyle modification counseling",
    },
  ]

  // Auto-save functionality
  useEffect(() => {
    if (notes.trim()) {
      setAutoSaveStatus("saving")
      const timer = setTimeout(() => {
        setAutoSaveStatus("saved")
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [notes])

  // Sync internal state if parent controls value
  useEffect(() => {
    if (typeof value === "string" && value !== notes) {
      setNotes(value)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const toggleRecording = () => {
    setIsRecording(!isRecording)
    // In real implementation, integrate with Eleven Labs API
  }

  const applyTemplate = (templateKey: string) => {
    const template = templates[templateKey as keyof typeof templates]
    setNotes(template.structure)
    onChange?.(template.structure)
    setSelectedTemplate(templateKey)
  }

  const generateAISummary = () => {
    // Simulate AI summarization
    const summary =
      language === "bn"
        ? "AI সারসংক্ষেপ: রোগী ডায়াবেটিস নিয়ন্ত্রণের জন্য এসেছেন। বর্তমান ওষুধ কার্যকর, কিন্তু খাদ্য নিয়ন্ত্রণে উন্নতি প্রয়োজন।"
        : "AI Summary: Patient presents for diabetes management. Current medication effective, but dietary control needs improvement."

    setNotes((prev) => prev + "\n\n" + summary)
  }

  return (
    <div className="space-y-4">
      {/* Notes Editor */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {language === "bn" ? "পরামর্শের নোট" : "Consultation Notes"}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant={autoSaveStatus === "saved" ? "default" : "secondary"} className="text-xs">
                {autoSaveStatus === "saved"
                  ? language === "bn"
                    ? "সংরক্ষিত"
                    : "Saved"
                  : autoSaveStatus === "saving"
                    ? language === "bn"
                      ? "সংরক্ষণ..."
                      : "Saving..."
                    : language === "bn"
                      ? "অসংরক্ষিত"
                      : "Unsaved"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Template Selection */}
          <div className="flex items-center gap-3">
            <Select value={selectedTemplate} onValueChange={applyTemplate}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder={language === "bn" ? "টেমপ্লেট নির্বাচন" : "Select Template"} />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(templates).map(([key, template]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <Template className="w-4 h-4" />
                      {template.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Voice recording removed as requested */}

            <Button variant="outline" size="sm" onClick={generateAISummary}>
              <Brain className="w-4 h-4 mr-2" />
              {language === "bn" ? "AI সারসংক্ষেপ" : "AI Summary"}
            </Button>
          </div>

          {/* Voice Recording Status */}
          {isRecording && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm text-red-700">
                {language === "bn" ? "রেকর্ডিং চলছে... স্পষ্ট করে বলুন" : "Recording... Speak clearly"}
              </span>
            </div>
          )}

          {/* Notes Textarea */}
          <Textarea
            ref={textareaRef}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value)
              onChange?.(e.target.value)
            }}
            placeholder={
              language === "bn"
                ? "এখানে পরামর্শের নোট লিখুন বা ভয়েস রেকর্ডিং ব্যবহার করুন..."
                : "Write consultation notes here or use voice recording..."
            }
            className="min-h-[400px] resize-none font-mono text-sm"
          />

          {/* Action Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              {language === "bn" ? "শেষ সংরক্ষণ: ২ মিনিট আগে" : "Last saved: 2 minutes ago"}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Save className="w-4 h-4 mr-2" />
                {language === "bn" ? "খসড়া সংরক্ষণ" : "Save Draft"}
              </Button>
              <Button size="sm">
                <FileText className="w-4 h-4 mr-2" />
                {language === "bn" ? "চূড়ান্ত করুন" : "Finalize"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Previous Consultations */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <History className="w-5 h-5" />
            {language === "bn" ? "পূর্ববর্তী পরামর্শ" : "Previous Consultations"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {previousConsultations.map((consultation, index) => (
              <div key={index} className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{consultation.date}</p>
                    <p className="text-xs text-muted-foreground mt-1">{consultation.summary}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <FileText className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
