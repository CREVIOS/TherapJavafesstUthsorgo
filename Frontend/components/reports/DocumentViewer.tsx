"use client"
import React, { useState, useEffect, useCallback } from 'react'
import {  BookOpen, RefreshCw, AlertCircle, CheckCircle, FileText, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import dynamic from 'next/dynamic'
import type { PatientReport } from '@/lib/api'
const PDFViewer = dynamic(() => import('./FileViwerPro').then(m => m.default), { ssr: false })

interface DocumentViewerProps {
  // New: pass a report directly (preferred)
  report?: Pick<PatientReport, 'id' | 'file_url' | 'file_name' | 'file_type' | 'title'>
  // Optional: alternatively provide identifiers to fetch the report
  patientId?: string
  reportId?: string
  // Kept for backward-compat where callers may still pass something; not used otherwise
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  selectedCell?: any | null
  onClose: () => void
  isMobile?: boolean
  documentOnlyMode?: boolean  // New prop to control if only document tab should be shown
  highlightData?: Array<{
    page: number
    section: string
    paragraph: number
    text_excerpt: string
    location_type: string
  }>
}

interface FileInfo {
  id: string
  original_filename: string
  file_size: number | null
  file_type: string | null
  storage_path: string | null
}

const urlCache = new Map<string, { fileInfo: FileInfo; signedUrl: string; timestamp: number }>()
const CACHE_DURATION = 45 * 60 * 1000

interface HighlightItem {
  page: number
  section?: string | null
  paragraph?: number | null
  text_excerpt: string
  location_type?: string | null
  bounding_info?: string | null
}

const sanitizeText = (text: string): string => {
  if (!text || typeof text !== 'string') return ''
  return text
    .replace(/[<>&"']/g, (char) => {
      const entityMap: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;'
      }
      return entityMap[char] || char
    })
    .slice(0, 10000)
}

const cleanTextExcerpt = (text: string): string => {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const parseJsonString = (str: string): any => {
  try {
    return JSON.parse(str)
  } catch {
    try {
      const decoded = str
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
      return JSON.parse(decoded)
    } catch {
      return str
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const parseSourceReference = (sourceRef: string): { raw: string; parsed?: any; isJson: boolean } => {
  if (!sourceRef || typeof sourceRef !== 'string') {
    return { raw: '', isJson: false }
  }
  const trimmed = sourceRef.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = parseJsonString(trimmed)
    if (typeof parsed === 'object') {
      return { raw: sourceRef, parsed, isJson: true }
    }
  }
  return { raw: sourceRef, isJson: false }
}

const isValidUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url)
    return urlObj.protocol === 'https:' && (
      urlObj.hostname.includes('supabase') ||
      urlObj.hostname.includes('amazonaws.com') ||
      urlObj.hostname.includes('storage.googleapis.com')
    )
  } catch {
    return false
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const extractTextContent = (item: any): string => {
  const possibleTextFields = ['text_excerpt', 'excerpt', 'text', 'content', 'description']
  for (const field of possibleTextFields) {
    if (item[field] && typeof item[field] === 'string' && item[field].trim()) {
      return item[field].trim()
    }
  }
  return 'No content available'
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const extractSectionInfo = (item: any): string => {
  const possibleSectionFields = ['section', 'title', 'subsection', 'chapter', 'heading']
  for (const field of possibleSectionFields) {
    if (item[field] && typeof item[field] === 'string' && item[field].trim()) {
      return item[field].trim()
    }
  }
  return 'Unknown Section'
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const extractLocationContext = (item: any): string | null => {
  const possibleContextFields = ['bounding_info', 'context', 'bbox', 'coordinates', 'region', 'area', 'location_context']
  for (const field of possibleContextFields) {
    if (item[field] && typeof item[field] === 'string' && item[field].trim()) {
      return item[field].trim()
    }
  }
  return null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const validateHighlightData = (data: any[]): HighlightItem[] => {
  if (!Array.isArray(data)) return []
  return data
    .filter(item => {
      if (!item || typeof item !== 'object') return false
      const page = Number(item.page)
      if (!page || page < 1 || page > 10000) return false
      const textContent = extractTextContent(item)
      if (!textContent || textContent === 'No content available') return false
      return true
    })
    .map(item => {
      const processedItem: HighlightItem = {
        page: Math.floor(Number(item.page)),
        text_excerpt: sanitizeText(extractTextContent(item)),
        section: sanitizeText(extractSectionInfo(item)),
        paragraph: item.paragraph && typeof item.paragraph === 'number' ? Math.floor(item.paragraph) : null,
        location_type: item.location_type && typeof item.location_type === 'string' ? sanitizeText(item.location_type) : 'content',
        bounding_info: extractLocationContext(item) ? sanitizeText(extractLocationContext(item)!) : null,
      }
      const additionalFields = ['context', 'subsection', 'title', 'description']
      additionalFields.forEach(field => {
        if (item[field] && typeof item[field] === 'string') {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (processedItem as any)[field] = sanitizeText(item[field])
        }
      })
      return processedItem
    })
    .slice(0, 1000)
}

const groupHighlightsByPage = (highlights: HighlightItem[]) => {
  const grouped = highlights.reduce((acc, highlight) => {
    const page = highlight.page
    if (!acc[page]) {
      acc[page] = []
    }
    acc[page].push(highlight)
    return acc
  }, {} as Record<number, HighlightItem[]>)

  return Object.keys(grouped)
    .map(Number)
    .sort((a: number, b: number) => a - b)
    .reduce((acc, page) => {
      acc[page] = grouped[page].sort((a: HighlightItem, b: HighlightItem) => {
        const sectionA = a.section || 'ZZZ_Unknown'
        const sectionB = b.section || 'ZZZ_Unknown'
        if (sectionA !== sectionB) {
          return sectionA.localeCompare(sectionB)
        }
        const paragraphA = a.paragraph || 0
        const paragraphB = b.paragraph || 0
        return paragraphA - paragraphB
      })
      return acc
    }, {} as Record<number, HighlightItem[]>)
}

export const DocumentViewer: React.FC<DocumentViewerProps> = ({
  report,
  patientId,
  reportId,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  selectedCell = null,
  onClose,
  documentOnlyMode = false,  // Default to false to maintain backward compatibility
  highlightData = []
}) => {
  const validatedHighlightData = validateHighlightData(highlightData)
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null)
  const [documentUrl, setDocumentUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retrying, setRetrying] = useState(false)

  const fetchFileInfo = useCallback(async (isRetry = false) => {
    // Prefer directly provided report
    if (!report && !(patientId && reportId)) {
      setError('No report specified')
      setLoading(false)
      return
    }
    try {
      if (isRetry) {
        setRetrying(true)
        setError(null)
      } else {
        setLoading(true)
        setError(null)
      }
      const cacheKey = report?.id || reportId || 'unknown'
      if (!isRetry && cacheKey !== 'unknown') {
        const cached = urlCache.get(cacheKey)
        const now = Date.now()
        if (cached && (now - cached.timestamp) < CACHE_DURATION) {
          setFileInfo(cached.fileInfo)
          setDocumentUrl(cached.signedUrl)
          setLoading(false)
          return
        }
      }
      // If report provided, use it directly, but prefer backend-signed URL if patientId is present
      if (report) {
        const inferredType = report.file_type || (report.file_url?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : null)
        const info: FileInfo = {
          id: report.id,
          original_filename: report.file_name || report.title || 'Document',
          file_size: null,
          file_type: inferredType,
          storage_path: null,
        }
        let signedUrl = report.file_url
        // Try to fetch a short-lived signed URL via backend if we have patientId
        if (patientId) {
          try {
            const { getReportSignedUrl } = await import('@/lib/api')
            signedUrl = await getReportSignedUrl(patientId, report.id)
          } catch (e) {
            // Fall back to the original url
          }
        }
        if (!isValidUrl(signedUrl)) {
          // Allow non-signed absolute URLs in dev
          try { new URL(signedUrl) } catch { throw new Error('Invalid document URL') }
        }
        const now = Date.now()
        urlCache.set(report.id, { fileInfo: info, signedUrl, timestamp: now })
        setFileInfo(info)
        setDocumentUrl(signedUrl)
        return
      }

      // Else fetch by ids from backend API
      if (patientId && reportId) {
        const { getPatientReport, getReportSignedUrl } = await import('@/lib/api')
        const r = await getPatientReport(patientId, reportId)
        const inferredType = r.file_type || (r.file_url?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : null)
        const info: FileInfo = {
          id: r.id,
          original_filename: r.file_name || r.title || 'Document',
          file_size: typeof (r as any).file_size_bytes === 'number' ? (r as any).file_size_bytes : null,
          file_type: inferredType,
          storage_path: null,
        }
        let signedUrl = r.file_url
        try {
          signedUrl = await getReportSignedUrl(patientId, reportId)
        } catch (e) {
          // fallback to stored URL
        }
        if (!isValidUrl(signedUrl)) {
          try { new URL(signedUrl) } catch { throw new Error('Invalid document URL') }
        }
        const now = Date.now()
        urlCache.set(r.id, { fileInfo: info, signedUrl, timestamp: now })
        setFileInfo(info)
        setDocumentUrl(signedUrl)
        return
      }
    } catch (err) {
      // Using console for dev visibility; can be replaced with toast if preferred.
      console.error('Error fetching file info:', err)
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out. Please try again.')
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load document')
      }
    } finally {
      setLoading(false)
      setRetrying(false)
    }
  }, [report, patientId, reportId])

  const handleRetry = useCallback(() => {
    fetchFileInfo(true)
  }, [fetchFileInfo])

  useEffect(() => {
    fetchFileInfo()
  }, [fetchFileInfo])

  // Viewer is controlled by parent via conditional render; proceed to render shell

  const displayValue = ''
  const hasDetailedAnswer = false
  const sourceReference = { raw: '', isJson: false } as { raw: string; isJson: boolean; parsed?: unknown }

  // Normalize common shapes of JSON source references into an array of highlight-like items
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const normalizeParsedToArray = (parsed: any): any[] => {
    if (!parsed) return []
    if (Array.isArray(parsed)) return parsed
    if (typeof parsed === 'object') {
      const candidateKeys = ['items', 'references', 'results', 'data', 'highlights']
      for (const key of candidateKeys) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const value: any = (parsed as any)[key]
        if (Array.isArray(value)) return value
      }
      // Single object with fields — treat as one-item array
      const indicativeKeys = ['page', 'text_excerpt', 'section', 'paragraph', 'location_type']
      if (indicativeKeys.some(k => Object.prototype.hasOwnProperty.call(parsed, k))) {
        return [parsed]
      }
    }
    return []
  }

  // Derive highlights from sourceRef JSON if present and merge with provided highlightData prop
  const derivedFromSourceRef = sourceReference.isJson ? validateHighlightData(normalizeParsedToArray(sourceReference.parsed as any)) : []
  const allHighlights = [...validatedHighlightData, ...derivedFromSourceRef]
  const groupedHighlights = groupHighlightsByPage(allHighlights)

  // Determine default tab based on mode
  const defaultTab = documentOnlyMode ? "document" : "analysis"

  return (
    <Sheet open={true} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-6xl p-0 flex flex-col h-full">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-gray-50 to-white">
          <SheetTitle className="truncate pr-4">
            {fileInfo?.original_filename || 'Document'}
          </SheetTitle>
        </div>

        <Tabs defaultValue={defaultTab} className="flex-1 flex flex-col min-h-0">
          <div className="px-6 py-3 border-b bg-white/80">
            <TabsList className={`grid ${documentOnlyMode ? 'grid-cols-1' : 'grid-cols-2'} bg-white border shadow-sm`}>
              {!documentOnlyMode && (
                <TabsTrigger value="analysis" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 transition-all">
                  <BookOpen className="h-4 w-4" />
                  Analysis
                </TabsTrigger>
              )}
              <TabsTrigger value="document" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 transition-all">
                <FileText className="h-4 w-4" />
                Document
                {validatedHighlightData.length > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs bg-amber-100 text-amber-800">
                    {validatedHighlightData.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          {!documentOnlyMode && (
            <TabsContent value="analysis" className="flex-1 flex flex-col mt-0 min-h-0">
              <div className="flex-1 overflow-y-auto p-6 space-y-6" style={{ maxHeight: 'calc(100vh - 200px)' }}>
                {hasDetailedAnswer && selectedCell.value && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <h3 className="font-semibold text-green-800">Quick Answer</h3>
                    </div>
                    <p className="text-green-700 leading-relaxed">{sanitizeText(selectedCell.value || '')}</p>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    <h3 className="font-semibold text-lg">
                      {hasDetailedAnswer ? 'Detailed Analysis' : 'Extracted Information'}
                    </h3>
                  </div>
                  <div className="bg-gray-50 border rounded-xl p-5">
                    <p className="whitespace-pre-wrap leading-relaxed text-gray-800 break-words">
                      {hasDetailedAnswer ? selectedCell.longValue : displayValue}
                    </p>
                  </div>
                </div>

                {Object.keys(groupedHighlights).length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-green-600" />
                      <h4 className="font-medium">Source References </h4>
                    </div>
                    <div className="space-y-4">
                      {Object.entries(groupedHighlights).map(([page, highlights]) => (
                        <div key={page} className="border border-gray-200 rounded-xl overflow-hidden">
                          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3 border-b">
                            <div className="flex items-center justify-between">
                              <h5 className="font-semibold text-blue-800">Page {page}</h5>
                              <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700 border-blue-300">
                                {highlights.length} reference{highlights.length > 1 ? 's' : ''}
                              </Badge>
                            </div>
                          </div>
                          <div className="p-4 space-y-4">
                            {highlights.map((highlight, index) => {
                              const contextItems = [] as Array<{ label: string; color: string; textColor: string }>
                              if (highlight.location_type) {
                                contextItems.push({ label: highlight.location_type, color: 'bg-white', textColor: 'text-gray-700' })
                              }
                              if (highlight.bounding_info) {
                                contextItems.push({ label: cleanTextExcerpt(highlight.bounding_info), color: 'bg-blue-50 border-blue-200', textColor: 'text-blue-700' })
                              }
                              const additionalContext = [] as string[]
                              // eslint-disable-next-line @typescript-eslint/no-explicit-any
                              if ((highlight as any).context) additionalContext.push((highlight as any).context)
                              // eslint-disable-next-line @typescript-eslint/no-explicit-any
                              if ((highlight as any).subsection) additionalContext.push((highlight as any).subsection)
                              // eslint-disable-next-line @typescript-eslint/no-explicit-any
                              if ((highlight as any).description) additionalContext.push((highlight as any).description)
                              return (
                                <div key={index} className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {highlight.section && (
                                        <span className="font-medium text-yellow-800">{highlight.section}</span>
                                      )}
                                      {highlight.paragraph && (
                                        <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-700">
                                          Para {highlight.paragraph}
                                        </Badge>
                                      )}
                                    </div>
                                    {contextItems.length > 0 && (
                                      <div className="flex items-center gap-2 flex-wrap">
                                        {contextItems.map((context, idx) => (
                                          <Badge key={idx} variant="outline" className={`text-xs capitalize ${context.color} ${context.textColor}`}>
                                            {context.label}
                                          </Badge>
                                        ))}
                                      </div>
                                    )}
                                    {additionalContext.length > 0 && (
                                      <div className="text-xs text-gray-600">
                                        {additionalContext.map((ctx, idx) => (
                                          <span key={idx}>
                                            {cleanTextExcerpt(ctx)}
                                            {idx < additionalContext.length - 1 && ' • '}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <div className="text-sm text-yellow-700">
                                    <p className="italic leading-relaxed">
                                      "{cleanTextExcerpt(highlight.text_excerpt)}"
                                    </p>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          <TabsContent value="document" className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 min-h-0 p-4 overflow-auto">
              {loading && (
                <div className="flex flex-col items-center justify-center h-full space-y-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                  <p className="font-medium text-gray-900">Loading document...</p>
                  <div className="space-y-2 w-full max-w-md">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-center justify-center h-full">
                  <Alert className="max-w-md border-red-200 bg-red-50">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <AlertDescription className="text-red-800">
                      <div className="space-y-3">
                        <p className="font-medium">Failed to load document</p>
                        <p className="text-sm">{error}</p>
                        <Button variant="outline" size="sm" onClick={handleRetry} disabled={retrying} className="gap-2">
                          {retrying ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                          Try Again
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {!loading && !error && documentUrl && fileInfo && (
                <div className="h-full border-2 border-gray-200 rounded-xl overflow-hidden shadow-inner bg-white flex flex-col">
                  {fileInfo.file_type?.toLowerCase().includes('pdf') ? (
                    <div className="flex-1 min-h-0 relative overflow-hidden">
                      <div className="absolute inset-0">
                      <PDFViewer publicURL={documentUrl} pageNumber={1} />
                      </div>
                      {/* Removed external open link to keep experience in-sheet */}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full space-y-4">
                      <div className="text-center">
                        <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                          {sanitizeText(fileInfo.original_filename || '')}
                        </h3>
                        <p className="text-gray-600 mb-4">
                          {sanitizeText(fileInfo.file_type?.toUpperCase() || 'Document')} • {fileInfo.file_size && typeof fileInfo.file_size === 'number' ? (Math.max(0, fileInfo.file_size) / 1024 / 1024).toFixed(1) + ' MB' : 'Unknown size'}
                        </p>
                        {/* Removed external open link */}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!loading && !error && !documentUrl && (
                <div className="flex items-center justify-center h-full">
                  <Alert className="max-w-md border-yellow-200 bg-yellow-50">
                    <AlertCircle className="h-5 w-5 text-yellow-600" />
                    <AlertDescription className="text-yellow-800">
                      <p className="font-medium">Document preview not available</p>
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}