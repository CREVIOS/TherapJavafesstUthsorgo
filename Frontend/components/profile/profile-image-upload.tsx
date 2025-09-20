"use client"

import { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { FileUpload } from "@/components/ui/file-upload"
import { Camera, X, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { uploadProfileImage } from "@/lib/api"

interface ProfileImageUploadProps {
  currentImageUrl?: string | null
  userName: string
  onImageUpdate: (newImageUrl: string) => void
  className?: string
}

export function ProfileImageUpload({ 
  currentImageUrl, 
  userName, 
  onImageUpdate, 
  className 
}: ProfileImageUploadProps) {
  const { toast } = useToast()
  const [isUploading, setIsUploading] = useState(false)

  const handleFileUpload = async (file: File) => {
    setIsUploading(true)
    try {
      const result = await uploadProfileImage(file)
      if (result?.profileUrl) {
        onImageUpdate(result.profileUrl)
        toast({
          title: "Profile image updated",
          description: "Your profile picture has been successfully updated"
        })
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
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n && n[0])
      .join("")
      .toUpperCase()
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                <AvatarImage 
                  src={currentImageUrl || undefined} 
                  alt={`${userName}'s profile`}
                />
                <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 text-3xl font-bold">
                  {getInitials(userName)}
                </AvatarFallback>
              </Avatar>
              
              {isUploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full">
                  <Loader2 className="h-8 w-8 animate-spin text-white" />
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <FileUpload
                onUpload={handleFileUpload}
                testName="Profile Image"
                disabled={isUploading}
                className="w-auto"
              />
              
              {currentImageUrl && (
                <Button
                  onClick={handleRemoveImage}
                  disabled={isUploading}
                  variant="outline"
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
  )
}