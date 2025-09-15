"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SymptomInputPanel } from "./symptom-input-panel"
import { EnhancedBodyDiagram } from "./enhanced-body-diagram"
import { PatientSelector } from "./patient-selector"
import { AIAnalysisPanel } from "./ai-analysis-panel"
import { Save, FileText, UserPlus, AlertCircle, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

export function DiagnosticFlow() {
  const [selectedPatient, setSelectedPatient] = useState<any>(null)
  const [symptoms, setSymptoms] = useState("")
  const [selectedBodyAreas, setSelectedBodyAreas] = useState<string[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleStartAnalysis = () => {
    if (!selectedPatient || (!symptoms.trim() && selectedBodyAreas.length === 0)) {
      return
    }
    setIsAnalyzing(true)
  }

  const canStartAnalysis = selectedPatient && (symptoms.trim() || selectedBodyAreas.length > 0)

  return (
    <div className="space-y-8">
      {/* Header with Gradient Background */}
      <div className="relative rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-6 mb-10 overflow-hidden shadow-lg">
        <div className="absolute inset-0 bg-white/40 backdrop-blur-md" />
        <div className="absolute right-0 bottom-0 w-80 h-80 bg-gradient-to-bl from-blue-100/40 to-indigo-200/40 rounded-full -mr-20 -mb-20 blur-3xl" />
        <div className="absolute left-0 top-0 w-40 h-40 bg-gradient-to-tr from-purple-100/20 to-indigo-200/20 rounded-full -ml-10 -mt-10 blur-2xl" />
        
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="animate-fade-in">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">AI Diagnostic Assessment</h1>
            <p className="text-slate-600 text-lg">Comprehensive patient assessment with AI-powered insights</p>
          </div>
          <div className="flex items-center gap-2">
            {!selectedPatient ? (
              <div className="flex items-center gap-2.5 text-amber-700 bg-amber-50 backdrop-blur-md px-5 py-2.5 rounded-lg border border-amber-200 shadow-md">
                <AlertCircle className="h-5 w-5 flex-shrink-0 text-amber-500" />
                <span className="font-medium">Select patient to continue</span>
              </div>
            ) : (
              <div className="text-center sm:text-right px-5 py-3 rounded-lg bg-blue-50 backdrop-blur-md border border-blue-200 shadow-md">
                <p className="text-sm text-blue-600 font-medium mb-1">Assessment for</p>
                <p className="font-semibold text-blue-700 text-lg">{selectedPatient.name}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Patient Selection */}
      <PatientSelector 
        selectedPatient={selectedPatient} 
        onPatientSelect={setSelectedPatient} 
      />

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-[600px]">
        {/* Left Panel - Symptom Input */}
        <div className="lg:col-span-1">
          <Card className="h-full border-slate-200 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
            <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-80"></div>
            <SymptomInputPanel 
              symptoms={symptoms} 
              onSymptomsChange={setSymptoms} 
              onStartAnalysis={handleStartAnalysis}
              canStartAnalysis={canStartAnalysis}
              selectedPatient={selectedPatient}
            />
          </Card>
        </div>

        {/* Right Panel - Analysis */}
        <div className="lg:col-span-2 space-y-8">
          {/* Enhanced Body Diagram */}
          <Card className="border-slate-200 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
            <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-violet-500 to-violet-600 opacity-80"></div>
            <EnhancedBodyDiagram 
              selectedAreas={selectedBodyAreas} 
              onAreaSelect={setSelectedBodyAreas}
              selectedPatient={selectedPatient}
            />
          </Card>

          {/* AI Analysis */}
          <Card className="border-slate-200 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
            <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-indigo-500 to-indigo-600 opacity-80"></div>
            <AIAnalysisPanel
              symptoms={symptoms}
              bodyAreas={selectedBodyAreas}
              isAnalyzing={isAnalyzing}
              onAnalysisComplete={() => setIsAnalyzing(false)}
              selectedPatient={selectedPatient}
            />
          </Card>
        </div>
      </div>

      {/* Action Bar */}
      <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
        <div className="absolute h-1.5 w-full top-0 left-0 bg-gradient-to-r from-blue-500 to-indigo-500 opacity-80" />
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <Button 
                variant="outline" 
                disabled={!selectedPatient}
                className={cn(
                  "w-full sm:w-auto border-slate-200 hover:border-slate-300",
                  "bg-white hover:bg-slate-50 shadow-sm hover:shadow",
                  "transition-all duration-300 py-5 px-5"
                )}
              >
                <span className="p-1 bg-blue-50 rounded-full mr-2 backdrop-blur-sm">
                  <Save className="w-4 h-4 text-blue-600" />
                </span>
                Save Assessment
              </Button>
              <Button 
                variant="outline" 
                disabled={!selectedPatient || selectedBodyAreas.length === 0}
                className={cn(
                  "w-full sm:w-auto border-slate-200 hover:border-slate-300",
                  "bg-white hover:bg-slate-50 shadow-sm hover:shadow",
                  "transition-all duration-300 py-5 px-5"
                )}
              >
                <span className="p-1 bg-indigo-50 rounded-full mr-2 backdrop-blur-sm">
                  <FileText className="w-4 h-4 text-indigo-600" />
                </span>
                Generate Report
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-3 sm:mt-0">
              {selectedPatient && (
                <Button 
                  disabled={!canStartAnalysis}
                  onClick={handleStartAnalysis}
                  className={cn(
                    "w-full sm:w-auto",
                    "bg-gradient-to-r from-blue-600 to-indigo-600",
                    "hover:from-blue-700 hover:to-indigo-700",
                    "text-white shadow-lg hover:shadow-xl shadow-blue-500/20 hover:shadow-blue-500/30",
                    "transition-all duration-300 py-5 px-6"
                  )}
                >
                  <span className="p-1 bg-blue-500/20 rounded-full mr-2 backdrop-blur-md">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                  Start AI Analysis
                </Button>
              )}
              <Button 
                variant="outline" 
                disabled={!selectedPatient}
                className={cn(
                  "w-full sm:w-auto border-slate-200 hover:border-slate-300",
                  "bg-white hover:bg-slate-50 shadow-sm hover:shadow",
                  "transition-all duration-300 py-5 px-5"
                )}
              >
                <span className="p-1 bg-violet-50 rounded-full mr-2 backdrop-blur-sm">
                  <UserPlus className="w-4 h-4 text-violet-600" />
                </span>
                Refer to Specialist
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}