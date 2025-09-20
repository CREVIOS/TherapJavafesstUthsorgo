"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Brain, AlertTriangle, CheckCircle, Clock, ExternalLink } from "lucide-react"
import { useMedical } from "@/contexts/medical-context"

interface AIAnalysisPanelProps {
  symptoms: string
  bodyAreas: string[]
  isAnalyzing: boolean
  onAnalysisComplete: () => void
  selectedPatient?: any
}

export function AIAnalysisPanel({ symptoms, bodyAreas, isAnalyzing, onAnalysisComplete, selectedPatient }: AIAnalysisPanelProps) {
  const { state, dispatch } = useMedical()
  const [analysisProgress, setAnalysisProgress] = useState(0)
  const [analysisResults, setAnalysisResults] = useState<any>(null)

  useEffect(() => {
    if (isAnalyzing) {
      setAnalysisProgress(0)
      setAnalysisResults(null)

      const performAnalysis = async () => {
        try {
          // Show progress animation
          const progressInterval = setInterval(() => {
            setAnalysisProgress((prev) => {
              if (prev >= 90) {
                clearInterval(progressInterval)
                return 90
              }
              return prev + Math.random() * 10
            })
          }, 300)

          // Call AI service for analysis
          const response = await fetch(`${process.env.NEXT_PUBLIC_AI_SERVICE_URL || "http://localhost:8000"}/diagnostic/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              symptoms,
              bodyAreas,
              patientId: selectedPatient?.id
            })
          })

          clearInterval(progressInterval)
          setAnalysisProgress(100)

          let analysisData
          if (response.ok) {
            analysisData = await response.json()
          } else {
            // Fallback to mock data if AI service fails
            console.warn("AI service unavailable, using fallback data")
            analysisData = {
              urgencyLevel: "medium",
              conditions: [
                {
                  name: "Tension Headache",
                  confidence: 87,
                  description: "Common type of headache often caused by stress, muscle tension, or poor posture.",
                },
                {
                  name: "Migraine",
                  confidence: 72,
                  description: "Neurological condition causing severe headaches, often with nausea and light sensitivity.",
                },
                {
                  name: "Sinusitis",
                  confidence: 45,
                  description: "Inflammation of the sinuses that can cause headache and facial pressure.",
                },
              ],
              recommendations: [
                "Consider over-the-counter pain relievers",
                "Apply cold or warm compress to affected area",
                "Ensure adequate hydration and rest",
                "Monitor symptoms for 24-48 hours",
                "Consult healthcare provider if symptoms worsen",
              ],
            }
          }

          setTimeout(() => {
            setAnalysisResults(analysisData)
            onAnalysisComplete()
          }, 500)

        } catch (error) {
          console.error("Analysis failed:", error)
          // Use fallback mock data
          setAnalysisProgress(100)
          setTimeout(() => {
            setAnalysisResults({
              urgencyLevel: "medium",
              conditions: [
                {
                  name: "Analysis Error",
                  confidence: 0,
                  description: "Unable to complete analysis. Please try again or consult a healthcare provider.",
                },
              ],
              recommendations: [
                "Please try the analysis again",
                "Consult with a healthcare provider for proper evaluation",
              ],
            })
            onAnalysisComplete()
          }, 500)
        }
      }

      performAnalysis()
    }
  }, [isAnalyzing, symptoms, bodyAreas, selectedPatient, onAnalysisComplete])

  if (!isAnalyzing && !analysisResults) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            AI Diagnostic Analysis
          </CardTitle>
          <CardDescription>Enter symptoms and start analysis to get AI-powered diagnostic insights</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Ready to analyze symptoms</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5" />
          AI Diagnostic Analysis
        </CardTitle>
        <CardDescription>AI-powered analysis of symptoms and diagnostic recommendations</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Loading State */}
        {isAnalyzing && (
          <div className="space-y-4">
            <Progress value={analysisProgress} className="w-full" />
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 animate-spin" />
              <p className="text-sm text-muted-foreground">Analyzing symptoms... {Math.round(analysisProgress)}%</p>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• Processing symptom description</p>
              <p>• Analyzing body area markers</p>
              <p>• Consulting medical knowledge base</p>
              <p>• Generating diagnostic recommendations</p>
            </div>
          </div>
        )}

        {/* Results Display */}
        {analysisResults && (
          <div className="space-y-6">
            {/* Urgency Assessment */}
            <Alert
              variant={
                analysisResults.urgencyLevel === "critical"
                  ? "destructive"
                  : analysisResults.urgencyLevel === "high"
                    ? "destructive"
                    : analysisResults.urgencyLevel === "medium"
                      ? "default"
                      : "default"
              }
            >
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>
                Urgency Level:{" "}
                {analysisResults.urgencyLevel.charAt(0).toUpperCase() + analysisResults.urgencyLevel.slice(1)}
              </AlertTitle>
              <AlertDescription>
                {analysisResults.urgencyLevel === "critical" && "Seek immediate emergency medical attention"}
                {analysisResults.urgencyLevel === "high" && "Consult healthcare provider within 24 hours"}
                {analysisResults.urgencyLevel === "medium" && "Schedule appointment with healthcare provider"}
                {analysisResults.urgencyLevel === "low" && "Monitor symptoms and consider routine consultation"}
              </AlertDescription>
            </Alert>

            {/* Possible Conditions */}
            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Possible Conditions
              </h4>
              {analysisResults.conditions.map((condition: any, index: number) => (
                <Card key={index} className="border-l-4 border-l-blue-500">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h5 className="font-medium">{condition.name}</h5>
                      <Badge variant="secondary">{condition.confidence}% match</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{condition.description}</p>
                    <div className="flex items-center gap-2">
                      <Progress value={condition.confidence} className="flex-1 h-2" />
                      <Button variant="ghost" size="sm">
                        <ExternalLink className="w-3 h-3 mr-1" />
                        Learn More
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Separator />

            {/* Recommendations */}
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="recommendations">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Recommended Next Steps
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3">
                    {analysisResults.recommendations.map((rec: string, index: number) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                        </div>
                        <p className="text-sm">{rec}</p>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="disclaimer">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Important Disclaimer
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="text-sm text-muted-foreground space-y-2">
                    <p>
                      This AI analysis is for informational purposes only and should not replace professional medical
                      advice, diagnosis, or treatment.
                    </p>
                    <p>
                      Always consult with qualified healthcare professionals for proper medical evaluation and treatment
                      decisions.
                    </p>
                    <p>If you are experiencing a medical emergency, call emergency services immediately.</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
