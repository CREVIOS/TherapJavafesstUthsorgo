"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { FileUpload } from "@/components/ui/file-upload"
import { Camera, X, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { uploadProfileImage } from "@/lib/api"

interface ProfileImageChangeDialogProps {
  currentImageUrl?: string | null
  userName: string
  onImageUpdate: (newImageUrl: string) => void
  children: React.ReactNode
}

export function ProfileImageChangeDialog({ 
  currentImageUrl, 
  userName, 
  onImageUpdate,
  children
}: ProfileImageChangeDialogProps) {
  const { toast } = useToast()
  const [isUploading, setIsUploading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const handleFileUpload = async (file: File) => {
    setIsUploading(true)
    try {
      const result = await uploadProfileImage(file)
      if (result?.profile_url) {
        onImageUpdate(result.profile_url)
        toast({
          title: "Profile image updated",
          description: "Your profile picture has been successfully updated"
        })
        setIsOpen(false) // Close dialog after successful upload
      }
    } catch (error) {
      console.error('Error uploading profile image:', error)
      toast({
        title: "Upload failed",
        description: "Failed to upload profile image. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleRemoveImage = () => {
    onImageUpdate("")
    toast({
      title: "Profile image removed",
      description: "Your profile picture has been removed"
    })
    setIsOpen(false) // Close dialog after removing image
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change Profile Picture</DialogTitle>
          <DialogDescription>
            Upload a new profile picture or remove the current one
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <div className="h-32 w-32 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-700 text-3xl font-bold border-4 border-white shadow-lg">
                    {currentImageUrl ? (
                      <img 
                        src={currentImageUrl} 
                        alt={`${userName}'s profile`}
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      userName
                        .split(" ")
                        .map((n) => n && n[0])
                        .join("")
                        .toUpperCase()
                    )}
                  </div>
                  
                  {isUploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full">
                      <Loader2 className="h-8 w-8 animate-spin text-white" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2 w-full">
                  <FileUpload
                    onUpload={handleFileUpload}
                    testName="Profile Image"
                    disabled={isUploading}
                    className="flex-1"
                  />
                  
                  {currentImageUrl && (
                    <Button
                      onClick={handleRemoveImage}
                      disabled={isUploading}
                      variant="outline"
                      className="flex-1"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Remove
                    </Button>
                  )}
                </div>

                <p className="text-sm text-gray-500 text-center">
                  Upload a JPEG, PNG, GIF, or WebP image<br />
                  Maximum file size: 5MB
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  )
}
