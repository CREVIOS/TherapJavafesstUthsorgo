"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Brain, Upload, Paperclip, Loader2, AlertTriangle, CheckCircle, Clock } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"

type AnalysisResult = {
  findings: string
  urgencyLevel: "low" | "medium" | "high" | "critical"
  recommendations: string[]
  possibleConditions: Array<{
    name: string
    confidence: number
    description: string
  }>
}

export function PatientAIAnalysis() {
  const { state } = useAuth()
  const { toast } = useToast()
  const [symptoms, setSymptoms] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    setFiles(selectedFiles)
  }

  const handleAnalyze = async () => {
    if (!symptoms.trim() && files.length === 0) {
      toast({ title: "Input required", description: "Please describe symptoms or upload images", variant: "destructive" })
      return
    }

    setAnalyzing(true)
    try {
      const formData = new FormData()
      formData.append("text", symptoms || "")
      files.forEach(file => formData.append("files", file))

      const response = await fetch(`${process.env.NEXT_PUBLIC_AI_SERVICE_URL || "http://localhost:8000"}/multimodal/analyze`, {
        method: "POST",
        body: formData
      })

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`)
      }

      const data = await response.json()
      setResult({
        findings: data.findings || "Analysis completed",
        urgencyLevel: data.urgencyLevel || "medium",
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : ["Consult with healthcare provider"],
        possibleConditions: Array.isArray(data.conditions) ? data.conditions : []
      })
    } catch (error) {
      console.error("Analysis error:", error)
      toast({ title: "Analysis failed", description: "Please try again", variant: "destructive" })
    } finally {
      setAnalyzing(false)
    }
  }

  const resetAnalysis = () => {
    setResult(null)
    setSymptoms("")
    setFiles([])
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-blue-600" />
              AI Health Analysis
            </CardTitle>
            <CardDescription>
              Describe your symptoms or upload medical images for AI-powered health insights
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Describe Your Symptoms</label>
                <Textarea
                  placeholder="Describe your symptoms in detail... (e.g., 'I have been experiencing severe headaches for the past 3 days, accompanied by nausea and sensitivity to light')"
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="min-h-[120px]"
                  disabled={analyzing}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Upload Medical Images (Optional)</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">Upload photos, X-rays, or medical documents</p>
                    <p className="text-xs text-gray-500">Supported: JPG, PNG, PDF (Max 10MB each)</p>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                    disabled={analyzing}
                  />
                  <Button
                    variant="outline"
                    className="mt-2"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    disabled={analyzing}
                  >
                    <Paperclip className="w-4 h-4 mr-2" />
                    Choose Files
                  </Button>
                  {files.length > 0 && (
                    <div className="mt-2">
                      <Badge variant="secondary">{files.length} file(s) selected</Badge>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleAnalyze}
                  disabled={analyzing || (!symptoms.trim() && files.length === 0)}
                  className="flex-1"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4 mr-2" />
                      Analyze Symptoms
                    </>
                  )}
                </Button>
                {result && (
                  <Button variant="outline" onClick={resetAnalysis}>
                    New Analysis
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Analysis Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Urgency Level */}
              <Alert
                variant={
                  result.urgencyLevel === "critical" || result.urgencyLevel === "high"
                    ? "destructive"
                    : "default"
                }
              >
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>
                  Urgency Level: {result.urgencyLevel.charAt(0).toUpperCase() + result.urgencyLevel.slice(1)}
                </AlertTitle>
                <AlertDescription>
                  {result.urgencyLevel === "critical" && "Seek immediate emergency medical attention"}
                  {result.urgencyLevel === "high" && "Consult healthcare provider within 24 hours"}
                  {result.urgencyLevel === "medium" && "Schedule appointment with healthcare provider"}
                  {result.urgencyLevel === "low" && "Monitor symptoms and consider routine consultation"}
                </AlertDescription>
              </Alert>

              {/* Findings */}
              <div>
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Key Findings
                </h3>
                <p className="text-gray-600 leading-relaxed">{result.findings}</p>
              </div>

              {/* Possible Conditions */}
              {result.possibleConditions.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Possible Conditions</h3>
                  <div className="space-y-3">
                    {result.possibleConditions.map((condition, index) => (
                      <Card key={index} className="border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium">{condition.name}</h4>
                            <Badge variant="secondary">{condition.confidence}% match</Badge>
                          </div>
                          <p className="text-sm text-gray-600">{condition.description}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              {/* Recommendations */}
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Recommendations
                </h3>
                <div className="space-y-2">
                  {result.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                      </div>
                      <p className="text-sm">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disclaimer */}
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Important Disclaimer</AlertTitle>
                <AlertDescription>
                  This AI analysis is for informational purposes only and should not replace professional medical
                  advice, diagnosis, or treatment. Always consult with qualified healthcare professionals for proper
                  medical evaluation and treatment decisions.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  )
}
