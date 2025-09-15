"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Brain, AlertTriangle, BookOpen, Lightbulb, Shield, ExternalLink } from "lucide-react"

interface AIAssistantSidebarProps {
  language: "en" | "bn"
  analysisResult?: {
    findings?: string
    risks?: string[]
    recommendations?: string[]
    citations?: { title: string; url: string; source?: string }[]
  } | null
  analyzing?: boolean
}

export function AIAssistantSidebar({ language, analysisResult, analyzing }: AIAssistantSidebarProps) {
  const analysisProgress = analyzing ? 70 : 100

  const aiSuggestions = [
    {
      type: "diagnosis",
      confidence: 87,
      title: language === "bn" ? "টাইপ ২ ডায়াবেটিস" : "Type 2 Diabetes Mellitus",
      description:
        language === "bn"
          ? "রক্তে গ্লুকোজের মাত্রা বৃদ্ধি এবং উপসর্গের ভিত্তিতে"
          : "Based on elevated glucose levels and presenting symptoms",
    },
    {
      type: "diagnosis",
      confidence: 72,
      title: language === "bn" ? "উচ্চ রক্তচাপ" : "Essential Hypertension",
      description: language === "bn" ? "ক্রমাগত উচ্চ রক্তচাপের রিডিং" : "Consistent elevated blood pressure readings",
    },
  ]

  const drugInteractions = [
    {
      severity: "high",
      drugs: ["Metformin", "Contrast Dye"],
      warning:
        language === "bn"
          ? "কনট্রাস্ট ডাই ব্যবহারের আগে মেটফরমিন বন্ধ করুন"
          : "Discontinue Metformin before contrast procedures",
    },
  ]

  const clinicalRecommendations = [
    {
      category: "investigation",
      title: language === "bn" ? "HbA1c পরীক্ষা" : "HbA1c Test",
      priority: "high",
      reason: language === "bn" ? "ডায়াবেটিস নিয়ন্ত্রণ মূল্যায়নের জন্য" : "To assess diabetes control over past 3 months",
    },
    {
      category: "lifestyle",
      title: language === "bn" ? "খাদ্য পরামর্শ" : "Dietary Counseling",
      priority: "medium",
      reason: language === "bn" ? "রক্তে গ্লুকোজ নিয়ন্ত্রণের জন্য" : "For better glycemic control",
    },
  ]

  // Display-only; analysis triggered from SymptomInputPanel

  return (
    <div className="space-y-4">
      {/* AI Analysis Header */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="w-5 h-5 text-purple-600" />
            {language === "bn" ? "AI সহায়ক" : "AI Assistant"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analyzing && (
            <div className="space-y-2">
              <Progress value={analysisProgress} className="w-full" />
              <p className="text-xs text-muted-foreground">
                {language === "bn" ? "বিশ্লেষণ চলছে..." : "Analyzing..."}
              </p>
            </div>
          )}
          {!analyzing && !analysisResult && (
            <p className="text-sm text-muted-foreground">{language === "bn" ? "উপসর্গ লিখে বিশ্লেষণ চালান" : "Enter symptoms and run analysis to see results"}</p>
          )}
        </CardContent>
      </Card>

      {/* AI Diagnostic Suggestions */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Lightbulb className="w-4 h-4 text-yellow-600" />
            {language === "bn" ? "রোগ নির্ণয়ের পরামর্শ" : "Diagnostic Suggestions"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {analysisResult?.findings ? (
            <div className="p-3 border rounded-lg">
              <h4 className="font-medium text-sm mb-2">{language === "bn" ? "বিশ্লেষণের ফলাফল" : "Findings"}</h4>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap">{analysisResult.findings}</p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{language === "bn" ? "এখানে ফলাফল দেখানো হবে" : "Results will appear here"}</p>
          )}
        </CardContent>
      </Card>

      {/* Drug Interaction Warnings */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            {language === "bn" ? "ওষুধের মিথস্ক্রিয়া" : "Drug Interactions"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analysisResult?.risks && analysisResult.risks.length > 0 ? (
            <div className="space-y-2">
              {analysisResult.risks.map((risk, i) => (
                <Alert key={i} variant="destructive" className="mb-2">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle className="text-sm">{language === "bn" ? "ঝুঁকি" : "Risk"}</AlertTitle>
                  <AlertDescription className="text-xs">{risk}</AlertDescription>
                </Alert>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{language === "bn" ? "কোনো ঝুঁকি পাওয়া যায়নি" : "No risks detected"}</p>
          )}
        </CardContent>
      </Card>

      {/* Clinical Recommendations */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="w-4 h-4 text-green-600" />
            {language === "bn" ? "চিকিৎসা পরামর্শ" : "Clinical Recommendations"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {analysisResult?.recommendations && analysisResult.recommendations.length > 0 ? (
            <div className="space-y-2">
              {analysisResult.recommendations.map((rec, i) => (
                <div key={i} className="p-3 border rounded-lg text-xs">{rec}</div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{language === "bn" ? "এখানে পরামর্শ দেখানো হবে" : "Recommendations will appear here"}</p>
          )}
        </CardContent>
      </Card>

      {/* Evidence-Based Guidelines */}
      <Card className="shadow-lg border-0">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Shield className="w-4 h-4 text-blue-600" />
            {language === "bn" ? "প্রমাণভিত্তিক নির্দেশিকা" : "Evidence-Based Guidelines"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analysisResult?.citations && analysisResult.citations.length > 0 ? (
            <div className="space-y-2 text-xs">
              {analysisResult.citations.map((c, i) => (
                <div key={i} className="p-2 bg-blue-50 rounded flex items-center justify-between">
                  <div>
                    <p className="font-medium">{c.title}</p>
                    <p className="text-muted-foreground">{c.source || ""}</p>
                  </div>
                  <a href={c.url} target="_blank" rel="noreferrer" className="text-blue-700 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{language === "bn" ? "এখানে উদ্ধৃতি দেখানো হবে" : "Citations will appear here"}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
