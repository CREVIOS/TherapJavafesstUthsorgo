"use client"

import { useRef, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Upload, Brain } from "lucide-react"

interface FileUploadProps {
  onUpload: (file: File, title?: string, testId?: string) => Promise<void>
  testName: string
  testId?: string
  disabled?: boolean
  className?: string
}

export function FileUpload({ onUpload, testName, testId, disabled = false, className }: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const MAX_SIZE_BYTES = 10 * 1024 * 1024
  const ALLOWED_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]

  const isAllowedType = (file: File) => file.type.startsWith("image/") || ALLOWED_TYPES.includes(file.type)

  const processFile = async (f: File) => {
    if (disabled || isUploading) return
    if (f.size > MAX_SIZE_BYTES) {
      setErrorMessage("File too large (max 10MB)")
      return
    }
    if (!isAllowedType(f)) {
      setErrorMessage("Unsupported file type. Use image, PDF or Word document.")
      return
    }
    setErrorMessage("")
    setIsUploading(true)
    try {
      await onUpload(f, f.name.replace(/\.[^/.]+$/, ""), testId)
    } catch (e: any) {
      setErrorMessage(e?.message || "Upload failed")
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const f = event.target.files?.[0]
    if (f) processFile(f)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault(); event.stopPropagation(); setIsDragging(false)
    const f = event.dataTransfer.files?.[0]
    if (f) processFile(f)
  }

  return (
    <Card
      className={cn(
        "border-dashed border-2 transition-colors w-full",
        isDragging ? "border-blue-400 bg-blue-50/40" : "border-gray-200 hover:border-blue-300",
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        className
      )}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click() }}
    >
      <CardContent
        className="p-4 sm:p-5"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true) }}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true) }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false) }}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          id="file-upload"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.tiff,.doc,.docx"
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled || isUploading}
        />
        <div className="flex flex-col items-center gap-2 text-center">
          <Upload className={cn(isDragging ? "w-12 h-12 text-blue-500" : "w-10 h-10 text-gray-400")} />
          <div className="text-sm font-medium text-gray-900 flex items-center gap-2">
            <Brain className="w-4 h-4 text-blue-600" />
            {isUploading ? "Uploading for AI analysis..." : `Drag & Drop or Click to Analyze ${testName}`}
          </div>
          <div className="text-xs text-gray-500">PDF, Images, DOC, DOCX (max 10MB)</div>
          <div className="mt-2 flex flex-wrap gap-1 justify-center">
            <Badge variant="outline" className="text-xs">PDF</Badge>
            <Badge variant="outline" className="text-xs">JPG</Badge>
            <Badge variant="outline" className="text-xs">PNG</Badge>
            <Badge variant="outline" className="text-xs">DOC</Badge>
            <Badge variant="outline" className="text-xs">DOCX</Badge>
          </div>
          {errorMessage && (
            <div className="text-xs text-red-600 mt-2 break-words">{errorMessage}</div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
