"use client"

import { PatientLayout } from "@/components/layout/patient-layout"
import { PatientAIAnalysis } from "@/components/patient/patient-ai-analysis"

export default function PatientAIAnalysisPage() {
  return (
    <PatientLayout 
      title="AI Health Analysis" 
      subtitle="Get AI-powered insights about your health data"
    >
      <PatientAIAnalysis />
    </PatientLayout>
  )
}
