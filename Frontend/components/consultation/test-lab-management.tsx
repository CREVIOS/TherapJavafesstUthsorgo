"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TestTube, Plus, TrendingUp, AlertTriangle, Download, Calendar, DollarSign, Clock, Search, FileText, Beaker, CheckCircle } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { listPatientTests, searchTestCategories, createPatientTest, type TestCategory } from "@/lib/api"
import { cn } from "@/lib/utils"

interface TestLabManagementProps {
  language: "en" | "bn"
}

export function TestLabManagement({ language }: TestLabManagementProps) {
  const params = useSearchParams()
  const patientId = params.get("patientId") || ""
  const appointmentId = params.get("appointmentId") || ""
  const { state } = useAuth()

  const [query, setQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [categories, setCategories] = useState<TestCategory[]>([])
  const [selectedCategory, setSelectedCategory] = useState<TestCategory | null>(null)
  const [resultSummary, setResultSummary] = useState("")
  const [recent, setRecent] = useState<any[]>([])

  useEffect(() => {
    const load = async () => {
      if (!patientId) return
      try {
        const tests = await listPatientTests(patientId)
        setRecent(tests || [])
      } catch {
        setRecent([])
      }
    }
    load()
  }, [patientId])

  const onSearch = async (text: string) => {
    setQuery(text)
    if (!text || text.length < 2) { setCategories([]); return }
    setSearching(true)
    try {
      const res = await searchTestCategories(text, 20)
      setCategories(res || [])
    } catch {
      setCategories([])
    } finally {
      setSearching(false)
    }
  }

  const onAssign = async () => {
    if (!patientId || !selectedCategory) return
    const payload: any = {
      providerId: state.user?.id || null,
      appointmentId: appointmentId || null,
      consultationId: null,
      testCategoryId: selectedCategory.id,
      resultSummary: resultSummary || null,
      abnormalFlags: null,
    }
    await createPatientTest(patientId, payload)
    setSelectedCategory(null)
    setResultSummary("")
    // refresh
    try { const tests = await listPatientTests(patientId); setRecent(tests || []) } catch {}
  }

  return (
    <Card className="border border-gray-200 rounded-xl">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <TestTube className="w-5 h-5 text-purple-600" />
          </div>
          <span className="text-xl font-semibold text-gray-900">
            {language === "bn" ? "পরীক্ষা ও ল্যাব" : "Tests & Lab Management"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <Tabs defaultValue="order" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-gray-100 rounded-lg p-1">
            <TabsTrigger 
              value="order" 
              className="rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm font-medium"
            >
              <Plus className="w-4 h-4 mr-2" />
              {language === "bn" ? "পরীক্ষা অর্ডার" : "Order Tests"}
            </TabsTrigger>
            <TabsTrigger 
              value="results" 
              className="rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm font-medium"
            >
              <FileText className="w-4 h-4 mr-2" />
              {language === "bn" ? "পূর্ববর্তী ফলাফল" : "Previous Results"}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="order" className="space-y-6 mt-6">
            {/* Search Section */}
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder={language === "bn" ? "টেস্ট খুঁজুন..." : "Search tests..."}
                  value={query}
                  onChange={(e) => onSearch(e.target.value)}
                  className="pl-10 rounded-lg border-gray-200 bg-gray-50 focus:bg-white transition-colors"
                />
              </div>
              
              {searching && (
                <div className="flex items-center gap-2 text-sm text-gray-500 px-1">
                  <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                  Searching…
                </div>
              )}
              
              {!searching && categories.length > 0 && (
                <Card className="border border-gray-200 rounded-lg">
                  <ScrollArea className="max-h-64">
                    <div className="p-2">
                      {categories.map((cat, index) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={cn(
                            "w-full text-left p-3 rounded-lg transition-all duration-200",
                            "hover:bg-blue-50 border border-transparent",
                            selectedCategory?.id === cat.id 
                              ? "bg-blue-50 border-blue-200 shadow-sm" 
                              : "hover:border-gray-200"
                          )}
                          onClick={() => setSelectedCategory(cat)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="font-medium text-sm text-gray-900 mb-1">
                                {cat.name}
                                {cat.testCode && (
                                  <Badge variant="outline" className="ml-2 text-xs">
                                    {cat.testCode}
                                  </Badge>
                                )}
                              </div>
                              {cat.sampleType && (
                                <div className="text-xs text-gray-600 mb-1">
                                  <Beaker className="w-3 h-3 inline mr-1" />
                                  {cat.sampleType}
                                </div>
                              )}
                              {cat.description && (
                                <div className="text-xs text-gray-500 line-clamp-2">
                                  {cat.description}
                                </div>
                              )}
                            </div>
                            {selectedCategory?.id === cat.id && (
                              <CheckCircle className="w-4 h-4 text-blue-600 flex-shrink-0 ml-2" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </Card>
              )}
            </div>

            <Separator />

            {/* Test Assignment Section */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-900">
                  {language === "bn" ? "নির্বাচিত টেস্ট" : "Selected Test"}
                </Label>
                <div className={cn(
                  "p-4 border-2 border-dashed rounded-lg min-h-[60px] flex items-center justify-center transition-all",
                  selectedCategory 
                    ? "border-blue-200 bg-blue-50" 
                    : "border-gray-200 bg-gray-50"
                )}>
                  {selectedCategory ? (
                    <div className="text-center">
                      <div className="font-medium text-blue-900">
                        {selectedCategory.name}
                        {selectedCategory.testCode && (
                          <Badge variant="outline" className="ml-2 bg-white">
                            {selectedCategory.testCode}
                          </Badge>
                        )}
                      </div>
                      {selectedCategory.sampleType && (
                        <div className="text-sm text-blue-700 mt-1">
                          Sample: {selectedCategory.sampleType}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-gray-500 text-sm">
                      {language === 'bn' ? 'কিছুই নির্বাচিত নয়' : 'No test selected'}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-900">
                  {language === "bn" ? "রেজাল্ট সারাংশ (ঐচ্ছিক)" : "Result Summary (optional)"}
                </Label>
                <Input
                  value={resultSummary}
                  onChange={(e) => setResultSummary(e.target.value)}
                  placeholder={language === "bn" ? "অতিরিক্ত নোট..." : "Additional notes..."}
                  className="rounded-lg border-gray-200"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <Button
                onClick={onAssign}
                disabled={!selectedCategory}
                className="rounded-lg bg-blue-600 hover:bg-blue-700 flex-1"
              >
                <Plus className="w-4 h-4 mr-2" />
                {language === "bn" ? "অ্যাসাইন" : "Assign Test"}
              </Button>
              <Button
                variant="outline"
                className="rounded-lg border-gray-200 hover:bg-gray-50"
              >
                <Calendar className="w-4 h-4 mr-2" />
                {language === "bn" ? "সময় নির্ধারণ" : "Schedule"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="results" className="space-y-6 mt-6">
            {/* Results Header */}
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-lg text-gray-900">
                {language === "bn" ? "সাম্প্রতিক ফলাফল" : "Recent Results"}
              </h4>
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                {recent.length} {language === "bn" ? "টি ফলাফল" : "Results"}
              </Badge>
            </div>

            {/* Results List */}
            <div className="space-y-4">
              {recent.length === 0 ? (
                <Card className="border-2 border-dashed border-gray-200 rounded-lg">
                  <CardContent className="pt-8 pb-8">
                    <div className="text-center">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <TestTube className="w-6 h-6 text-gray-400" />
                      </div>
                      <div className="text-gray-500 font-medium">
                        {language === "bn" ? "কোনো ফলাফল পাওয়া যায়নি" : "No results found"}
                      </div>
                      <div className="text-sm text-gray-400 mt-1">
                        {language === "bn" ? "টেস্ট অর্ডার করার পর এখানে ফলাফল দেখা যাবে" : "Results will appear here after ordering tests"}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <ScrollArea className="max-h-96">
                  <div className="space-y-3 pr-4">
                    {recent.map((result: any, index: number) => (
                      <Card key={result.id || index} className="border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-purple-100 rounded-lg">
                                <TestTube className="w-4 h-4 text-purple-600" />
                              </div>
                              <div>
                                <h5 className="font-medium text-gray-900">
                                  {result.test_name || result.testName || 'Test'}
                                </h5>
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {result.created_at || result.createdAt || ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {result.test_code || result.testCode ? (
                                <Badge variant="outline" className="text-xs bg-gray-50">
                                  {result.test_code || result.testCode}
                                </Badge>
                              ) : null}
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div className="space-y-1">
                              <p className="text-gray-500 font-medium">Summary:</p>
                              <p className="text-gray-900">
                                {result.result_summary || result.resultSummary || '-'}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-gray-500 font-medium">Sample Type:</p>
                              <p className="text-gray-900 flex items-center gap-1">
                                <Beaker className="w-3 h-3" />
                                {result.sample_type || result.sampleType || '-'}
                              </p>
                            </div>
                          </div>
                          
                          {result.abnormal_flags && (
                            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                              <div className="flex items-center gap-2 text-red-700">
                                <AlertTriangle className="w-4 h-4" />
                                <span className="text-sm font-medium">Abnormal Flags</span>
                              </div>
                              <div className="text-xs text-red-600 mt-1">
                                {JSON.stringify(result.abnormal_flags)}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>

            {/* Download Button */}
            {recent.length > 0 && (
              <Button
                variant="outline"
                className="w-full rounded-lg border-gray-200 hover:bg-gray-50"
              >
                <Download className="w-4 h-4 mr-2" />
                {language === "bn" ? "সব ফলাফল ডাউনলোড" : "Download All Results"}
              </Button>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}