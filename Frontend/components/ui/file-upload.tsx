"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Upload, FileText, Image, X, CheckCircle, AlertCircle, File } from "lucide-react"
import { cn } from "@/lib/utils"

interface FileUploadProps {
  onUpload: (file: File, title?: string, testId?: string) => Promise<void>
  testName: string
  testId?: string
  disabled?: boolean
  className?: string
}

export function FileUpload({ onUpload, testName, testId, disabled = false, className }: FileUploadProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState("")
  const [isUploading, setIsUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const MAX_SIZE_BYTES = 10 * 1024 * 1024
  const ALLOWED_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]

  const isAllowedType = (file: File) => {
    if (file.type.startsWith("image/")) return true
    return ALLOWED_TYPES.includes(file.type)
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.size > MAX_SIZE_BYTES) {
        setErrorMessage("File too large (max 10MB)")
        setUploadStatus("error")
        return
      }
      if (!isAllowedType(selectedFile)) {
        setErrorMessage("Unsupported file type. Use image, PDF or Word document.")
        setUploadStatus("error")
        return
      }
      setFile(selectedFile)
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ""))
      setUploadStatus("idle")
      setErrorMessage("")
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
    const dropped = event.dataTransfer.files?.[0]
    if (!dropped) return
    if (dropped.size > MAX_SIZE_BYTES) {
      setErrorMessage("File too large (max 10MB)")
      setUploadStatus("error")
      return
    }
    if (!isAllowedType(dropped)) {
      setErrorMessage("Unsupported file type. Use image, PDF or Word document.")
      setUploadStatus("error")
      return
    }
    setFile(dropped)
    setTitle(dropped.name.replace(/\.[^/.]+$/, ""))
    setUploadStatus("idle")
    setErrorMessage("")
  }

  const handleUpload = async () => {
    if (!file) return

    setIsUploading(true)
    setUploadStatus("idle")
    setErrorMessage("")

    try {
      await onUpload(file, title || file.name, testId)
      setUploadStatus("success")
      setTimeout(() => {
        setIsOpen(false)
        setFile(null)
        setTitle("")
        setUploadStatus("idle")
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
      }, 1500)
    } catch (error) {
      setUploadStatus("error")
      setErrorMessage(error instanceof Error ? error.message : "Upload failed")
    } finally {
      setIsUploading(false)
    }
  }

  const handleClose = () => {
    if (!isUploading) {
      setIsOpen(false)
      setFile(null)
      setTitle("")
      setUploadStatus("idle")
      setErrorMessage("")
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith("image/")) {
      return <Image className="w-5 h-5 text-blue-500" />
    }
    if (fileType === "application/pdf") {
      return <FileText className="w-5 h-5 text-red-500" />
    }
    return <File className="w-5 h-5 text-gray-500" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getFileTypeBadge = (fileType: string) => {
    if (fileType.startsWith("image/")) {
      return <Badge variant="secondary" className="bg-blue-100 text-blue-700">Image</Badge>
    }
    if (fileType === "application/pdf") {
      return <Badge variant="secondary" className="bg-red-100 text-red-700">PDF</Badge>
    }
    if (fileType.includes("word") || fileType.includes("document")) {
      return <Badge variant="secondary" className="bg-green-100 text-green-700">Document</Badge>
    }
    return <Badge variant="secondary">File</Badge>
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className={cn(
            "h-8 px-3 text-xs font-medium transition-all duration-200",
            "hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700",
            "focus:ring-2 focus:ring-blue-500 focus:ring-offset-1",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            className
          )}
        >
          <Upload className="w-3 h-3 mr-1.5" />
          Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-xl font-semibold">Upload Test Report</DialogTitle>
          <DialogDescription className="text-base">
            Upload your test report for <span className="font-semibold text-blue-600">{testName}</span>
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* File Selection Section */}
          <Card className={cn(
            "border-dashed border-2 transition-colors",
            isDragging ? "border-blue-400 bg-blue-50/40" : "border-gray-200 hover:border-blue-300"
          )}>
            <CardContent 
              className="p-6"
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true) }}
              onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true) }}
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false) }}
              onDrop={handleDrop}
            >
              <div className="space-y-4">
                <div className="text-center">
                  <Upload className={cn("mx-auto mb-3", isDragging ? "w-14 h-14 text-blue-500" : "w-12 h-12 text-gray-400")} />
                  <h3 className="text-lg font-medium text-gray-900 mb-1">Drag & Drop to Upload</h3>
                  <p className="text-sm text-gray-500 mb-4">or click to browse from your device</p>
                </div>
                
                <div className="space-y-3">
                  <div
                    className="relative"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Input
                      ref={fileInputRef}
                      id="file-upload"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.tiff,.doc,.docx"
                      onChange={handleFileSelect}
                      className="cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      disabled={isUploading}
                    />
                  </div>
                  
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Badge variant="outline" className="text-xs">PDF</Badge>
                    <Badge variant="outline" className="text-xs">JPG</Badge>
                    <Badge variant="outline" className="text-xs">PNG</Badge>
                    <Badge variant="outline" className="text-xs">GIF</Badge>
                    <Badge variant="outline" className="text-xs">DOC</Badge>
                    <Badge variant="outline" className="text-xs">DOCX</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* File Preview */}
          {file && (
            <Card className="border-blue-200 bg-blue-50/50">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    {getFileIcon(file.type)}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFile(null)
                          if (fileInputRef.current) {
                            fileInputRef.current.value = ""
                          }
                        }}
                        disabled={isUploading}
                        className="h-6 w-6 p-0 hover:bg-red-100 text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      {getFileTypeBadge(file.type)}
                      <span className="text-xs text-gray-500">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Title Input Section */}
          <div className="space-y-3">
            <Label htmlFor="report-title" className="text-sm font-medium text-gray-700">
              Report Title (Optional)
            </Label>
            <Input
              id="report-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a custom title for this report"
              disabled={isUploading}
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              Leave empty to use the filename as the title
            </p>
          </div>

          <Separator />

          {/* Upload Status */}
          {uploadStatus === "success" && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-green-800">
                      Report uploaded successfully!
                    </p>
                    <p className="text-xs text-green-600">
                      Your test report has been saved and is now available.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {uploadStatus === "error" && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-800">
                      Upload failed
                    </p>
                    <p className="text-xs text-red-600">
                      {errorMessage || "Please try again or contact support if the problem persists."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isUploading}
              className="min-w-[80px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!file || isUploading}
              className="min-w-[120px]"
            >
              {isUploading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Uploading...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Upload Report
                </div>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
