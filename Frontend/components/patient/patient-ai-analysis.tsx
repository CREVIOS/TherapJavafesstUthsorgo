"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import {
  Brain,
  Mic,
  Camera,
  Upload,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Activity,
  Heart,
  Thermometer,
  Scale,
  Eye,
  Plus,
  Search,
} from "lucide-react"

const analysisHistory = [
  {
    id: "analysis_001",
    date: "2024-01-12",
    symptoms: "Chest pain, shortness of breath, dizziness",
    confidence: 85,
    primaryCondition: "Anxiety-related chest discomfort",
    riskLevel: "low",
    recommendations: [
      "Consult with a cardiologist for proper evaluation",
      "Practice deep breathing exercises",
      "Monitor symptoms and keep a diary",
      "Avoid caffeine and stress triggers",
    ],
    redFlags: ["Persistent chest pain", "Severe shortness of breath"],
    followUpNeeded: true,
    doctorRecommendation: "Dr. Sarah Johnson - Cardiologist",
  },
  {
    id: "analysis_002",
    date: "2024-01-08",
    symptoms: "Headache, fatigue, mild fever",
    confidence: 92,
    primaryCondition: "Viral upper respiratory infection",
    riskLevel: "low",
    recommendations: [
      "Rest and stay hydrated",
      "Take over-the-counter pain relievers as needed",
      "Monitor temperature regularly",
      "Isolate if fever persists",
    ],
    redFlags: ["High fever above 102°F", "Severe headache"],
    followUpNeeded: false,
    outcome: "Resolved within 5 days",
  },
]

const healthMetrics = [
  { name: "Blood Pressure", value: "120/80", unit: "mmHg", status: "normal", trend: "stable" },
  { name: "Heart Rate", value: "72", unit: "bpm", status: "normal", trend: "stable" },
  { name: "Temperature", value: "98.6", unit: "°F", status: "normal", trend: "stable" },
  { name: "Weight", value: "65", unit: "kg", status: "normal", trend: "decreasing" },
  { name: "Blood Sugar", value: "95", unit: "mg/dL", status: "normal", trend: "stable" },
]

type RiskLevel = "low" | "medium" | "high"

type PossibleCause = {
  condition: string
  probability: number
}

type AnalysisResult = {
  confidence: number
  primaryCondition: string
  riskLevel: RiskLevel
  recommendations: string[]
  redFlags: string[]
  followUpNeeded: boolean
  doctorRecommendation: string
  possibleCauses: PossibleCause[]
}

export function PatientAIAnalysis() {
  const [symptoms, setSymptoms] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [isRecording, setIsRecording] = useState(false)

  const handleAnalyzeSymptoms = async () => {
    if (!symptoms.trim()) return

    setIsAnalyzing(true)
    // Simulate AI analysis
    await new Promise((resolve) => setTimeout(resolve, 3000))

    const mockResult: AnalysisResult = {
      confidence: 88,
      primaryCondition: "Tension headache with mild anxiety",
      riskLevel: "low",
      recommendations: [
        "Apply cold or warm compress to head and neck",
        "Practice relaxation techniques",
        "Ensure adequate sleep (7-8 hours)",
        "Stay hydrated and maintain regular meals",
        "Consider stress management techniques",
      ],
      redFlags: ["Sudden severe headache", "Vision changes", "Neck stiffness"],
      followUpNeeded: true,
      doctorRecommendation: "Dr. Ahmed Rahman - Internal Medicine",
      possibleCauses: [
        { condition: "Tension headache", probability: 65 },
        { condition: "Mild anxiety", probability: 23 },
        { condition: "Dehydration", probability: 12 },
      ],
    }

    setAnalysisResult(mockResult)
    setIsAnalyzing(false)
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedImage(file)
    }
  }

  const handleVoiceRecording = () => {
    setIsRecording(!isRecording)
    // Implement voice recording logic
  }

  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case "low":
        return "text-green-600 bg-green-50 border-green-200"
      case "medium":
        return "text-yellow-600 bg-yellow-50 border-yellow-200"
      case "high":
        return "text-red-600 bg-red-50 border-red-200"
      default:
        return "text-gray-600 bg-gray-50 border-gray-200"
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Health Analysis</h1>
          <p className="text-gray-600 mt-1">Get instant health insights powered by artificial intelligence</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          Emergency Analysis
        </Button>
      </div>

      <Tabs defaultValue="analyze" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="analyze">New Analysis</TabsTrigger>
          <TabsTrigger value="history">Analysis History</TabsTrigger>
          <TabsTrigger value="metrics">Health Metrics</TabsTrigger>
        </TabsList>

        <TabsContent value="analyze" className="space-y-6">
          {/* Symptom Input */}
          <Card className="shadow-lg border-0 bg-gradient-to-r from-blue-50 to-purple-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-blue-600" />
                AI-Powered Symptom Analysis
              </CardTitle>
              <CardDescription>
                Describe your symptoms in detail for accurate AI analysis and personalized recommendations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="symptoms">Describe your symptoms</Label>
                <Textarea
                  id="symptoms"
                  placeholder="e.g., I have been experiencing a persistent headache for the past 2 days, along with mild nausea and sensitivity to light..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="min-h-[120px]"
                />
              </div>

              {/* Additional Input Methods */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Voice Input</Label>
                  <Button variant="outline" className="w-full bg-transparent" onClick={handleVoiceRecording}>
                    <Mic className={`w-4 h-4 mr-2 ${isRecording ? "text-red-500" : ""}`} />
                    {isRecording ? "Stop Recording" : "Record Symptoms"}
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label>Image Upload</Label>
                  <div className="relative">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="image-upload"
                    />
                    <Button
                      variant="outline"
                      className="w-full bg-transparent"
                      onClick={() => document.getElementById("image-upload")?.click()}
                    >
                      <Camera className="w-4 h-4 mr-2" />
                      Upload Image
                    </Button>
                  </div>
                  {selectedImage && <p className="text-xs text-gray-600">Selected: {selectedImage.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label>Document Upload</Label>
                  <Button variant="outline" className="w-full bg-transparent">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Reports
                  </Button>
                </div>
              </div>

              <Button
                onClick={handleAnalyzeSymptoms}
                disabled={!symptoms.trim() || isAnalyzing}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {isAnalyzing ? (
                  <>
                    <Brain className="w-4 h-4 mr-2 animate-pulse" />
                    Analyzing Symptoms...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Analyze Symptoms
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Analysis Progress */}
          {isAnalyzing && (
            <Card className="shadow-lg border-0">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-blue-600 animate-pulse" />
                    <span className="font-medium">AI Analysis in Progress</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Processing symptoms...</span>
                      <span>33%</span>
                    </div>
                    <Progress value={33} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Matching conditions...</span>
                      <span>66%</span>
                    </div>
                    <Progress value={66} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Generating recommendations...</span>
                      <span>100%</span>
                    </div>
                    <Progress value={100} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Analysis Results */}
          {analysisResult && (
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  Analysis Complete
                </CardTitle>
                <CardDescription>AI confidence level: {analysisResult.confidence}%</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Primary Condition */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h3 className="font-semibold text-blue-900 mb-2">Most Likely Condition</h3>
                  <p className="text-blue-800">{analysisResult.primaryCondition}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge className={getRiskColor(analysisResult.riskLevel)}>
                      {analysisResult.riskLevel.toUpperCase()} RISK
                    </Badge>
                    <span className="text-sm text-blue-600">Confidence: {analysisResult.confidence}%</span>
                  </div>
                </div>

                {/* Possible Causes */}
                <div>
                  <h3 className="font-semibold mb-3">Possible Causes</h3>
                  <div className="space-y-2">
                    {analysisResult.possibleCauses.map((cause, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm">{cause.condition}</span>
                        <div className="flex items-center gap-2">
                          <Progress value={cause.probability} className="w-20 h-2" />
                          <span className="text-sm text-gray-600">{cause.probability}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendations */}
                <div>
                  <h3 className="font-semibold mb-3">Recommendations</h3>
                  <div className="space-y-2">
                    {analysisResult.recommendations.map((rec: string, index: number) => (
                      <div key={index} className="flex items-start gap-2 p-2">
                        <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Red Flags */}
                {analysisResult.redFlags.length > 0 && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Seek immediate medical attention if you experience:</strong>
                      <ul className="list-disc list-inside mt-2">
                        {analysisResult.redFlags.map((flag: string, index: number) => (
                          <li key={index}>{flag}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Doctor Recommendation */}
                {analysisResult.followUpNeeded && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <h3 className="font-semibold text-green-900 mb-2">Recommended Doctor</h3>
                    <p className="text-green-800 mb-3">{analysisResult.doctorRecommendation}</p>
                    <Button className="bg-green-600 hover:bg-green-700">Book Appointment</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <div className="space-y-4">
            {analysisHistory.map((analysis) => (
              <Card key={analysis.id} className="shadow-lg border-0">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">{analysis.primaryCondition}</h3>
                      <p className="text-sm text-gray-600">{analysis.date}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getRiskColor(analysis.riskLevel)}>
                        {analysis.riskLevel.toUpperCase()} RISK
                      </Badge>
                      <span className="text-sm text-gray-600">{analysis.confidence}% confidence</span>
                    </div>
                  </div>
                  <div className="mb-4">
                    <p className="text-sm text-gray-700">
                      <strong>Symptoms:</strong> {analysis.symptoms}
                    </p>
                  </div>
                  {analysis.outcome && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800">
                        <strong>Outcome:</strong> {analysis.outcome}
                      </p>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                    {analysis.followUpNeeded && (
                      <Button size="sm" className="bg-green-600 hover:bg-green-700">
                        Book Follow-up
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-6">
          <Card className="shadow-lg border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                Health Metrics Overview
              </CardTitle>
              <CardDescription>Track your vital signs and health indicators</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {healthMetrics.map((metric, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium">{metric.name}</h3>
                      <div className="flex items-center gap-1">
                        {metric.name === "Heart Rate" && <Heart className="w-4 h-4 text-red-500" />}
                        {metric.name === "Temperature" && <Thermometer className="w-4 h-4 text-orange-500" />}
                        {metric.name === "Weight" && <Scale className="w-4 h-4 text-blue-500" />}
                        {metric.trend === "stable" && <TrendingUp className="w-4 h-4 text-gray-500" />}
                        {metric.trend === "increasing" && <TrendingUp className="w-4 h-4 text-green-500" />}
                        {metric.trend === "decreasing" && <TrendingUp className="w-4 h-4 text-red-500 rotate-180" />}
                      </div>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-bold">{metric.value}</span>
                      <span className="text-sm text-gray-600">{metric.unit}</span>
                    </div>
                    <Badge variant={metric.status === "normal" ? "default" : "destructive"} className="mt-2">
                      {metric.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
