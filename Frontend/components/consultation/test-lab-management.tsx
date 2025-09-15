"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TestTube, Plus, TrendingUp, AlertTriangle, Download, Calendar, DollarSign, Clock } from "lucide-react"

interface TestLabManagementProps {
  language: "en" | "bn"
}

export function TestLabManagement({ language }: TestLabManagementProps) {
  const [selectedTests, setSelectedTests] = useState<string[]>([])

  const commonTests = [
    {
      id: "hba1c",
      name: language === "bn" ? "HbA1c" : "HbA1c",
      category: "Diabetes",
      cost: 800,
      duration: "2 hours",
      description: language === "bn" ? "গত ৩ মাসের গ্লুকোজ নিয়ন্ত্রণ" : "3-month glucose control",
    },
    {
      id: "lipid",
      name: language === "bn" ? "লিপিড প্রোফাইল" : "Lipid Profile",
      category: "Cardiac",
      cost: 1200,
      duration: "4 hours",
      description: language === "bn" ? "কোলেস্টেরল এবং ট্রাইগ্লিসারাইড" : "Cholesterol and triglycerides",
    },
    {
      id: "cbc",
      name: language === "bn" ? "সিবিসি" : "Complete Blood Count",
      category: "General",
      cost: 500,
      duration: "1 hour",
      description: language === "bn" ? "সম্পূর্ণ রক্ত পরীক্ষা" : "Complete blood analysis",
    },
  ]

  const previousResults = [
    {
      date: "2024-01-10",
      test: "HbA1c",
      result: "7.2%",
      normal: "< 7.0%",
      status: "high",
      trend: "improving",
    },
    {
      date: "2024-01-10",
      test: "Fasting Glucose",
      result: "145 mg/dL",
      normal: "70-100 mg/dL",
      status: "high",
      trend: "stable",
    },
  ]

  const toggleTest = (testId: string) => {
    setSelectedTests((prev) => (prev.includes(testId) ? prev.filter((id) => id !== testId) : [...prev, testId]))
  }

  const getTotalCost = () => {
    return selectedTests.reduce((total, testId) => {
      const test = commonTests.find((t) => t.id === testId)
      return total + (test?.cost || 0)
    }, 0)
  }

  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <TestTube className="w-5 h-5 text-purple-600" />
          {language === "bn" ? "পরীক্ষা ও ল্যাব" : "Tests & Lab Management"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="order" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="order">{language === "bn" ? "পরীক্ষা অর্ডার" : "Order Tests"}</TabsTrigger>
            <TabsTrigger value="results">{language === "bn" ? "পূর্ববর্তী ফলাফল" : "Previous Results"}</TabsTrigger>
          </TabsList>

          <TabsContent value="order" className="space-y-4">
            {/* Test Selection */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">{language === "bn" ? "সাধারণ পরীক্ষা" : "Common Tests"}</h4>
              {commonTests.map((test) => (
                <div
                  key={test.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedTests.includes(test.id) ? "bg-blue-50 border-blue-200" : "hover:bg-gray-50"
                  }`}
                  onClick={() => toggleTest(test.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h5 className="font-medium text-sm">{test.name}</h5>
                        <Badge variant="outline" className="text-xs">
                          {test.category}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{test.description}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-3 h-3" />৳{test.cost}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {test.duration}
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant={selectedTests.includes(test.id) ? "default" : "outline"}>
                      {selectedTests.includes(test.id) ? "Selected" : "Select"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            {selectedTests.length > 0 && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-sm mb-2">{language === "bn" ? "অর্ডার সারসংক্ষেপ" : "Order Summary"}</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>{language === "bn" ? "নির্বাচিত পরীক্ষা:" : "Selected Tests:"}</span>
                    <span>{selectedTests.length}</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>{language === "bn" ? "মোট খরচ:" : "Total Cost:"}</span>
                    <span>৳{getTotalCost()}</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" className="flex-1">
                    <Plus className="w-3 h-3 mr-2" />
                    {language === "bn" ? "অর্ডার করুন" : "Place Order"}
                  </Button>
                  <Button size="sm" variant="outline">
                    <Calendar className="w-3 h-3 mr-2" />
                    {language === "bn" ? "সময় নির্ধারণ" : "Schedule"}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="results" className="space-y-4">
            {/* Results Timeline */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm">{language === "bn" ? "সাম্প্রতিক ফলাফল" : "Recent Results"}</h4>
              {previousResults.map((result, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h5 className="font-medium text-sm">{result.test}</h5>
                      <p className="text-xs text-muted-foreground">{result.date}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={result.status === "high" ? "destructive" : "default"} className="text-xs">
                        {result.status}
                      </Badge>
                      {result.trend === "improving" && <TrendingUp className="w-4 h-4 text-green-600" />}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Result:</p>
                      <p className="font-medium">{result.result}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Normal Range:</p>
                      <p className="font-medium">{result.normal}</p>
                    </div>
                  </div>
                  {result.status === "high" && (
                    <div className="mt-2 p-2 bg-red-50 rounded text-xs">
                      <div className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-red-600" />
                        <span className="text-red-700">
                          {language === "bn" ? "স্বাভাবিকের চেয়ে বেশি" : "Above normal range"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Button variant="outline" className="w-full bg-transparent">
              <Download className="w-4 h-4 mr-2" />
              {language === "bn" ? "সব ফলাফল ডাউনলোড" : "Download All Results"}
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
