"use client"

import { DoctorLayout } from "@/components/layout/doctor-layout"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useState, useEffect } from "react"
import { Briefcase, MapPin, Award, Clock, FileCheck, User, Building, QrCode } from "lucide-react"
import { apiGet, apiPut, getUserProfileImageUrlPublic, buildUserProfileImagePublic } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import BMDCVerificationDialog from "@/components/doctor/bmdc-verification-dialog"
import QRCode from "react-qr-code"
import { ProfileImageChangeDialog } from "@/components/profile/profile-image-change-dialog"

// Type definition for provider profile data
interface ProviderProfile {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  specialization: string;
  licenseNumber: string;
  location: string | null;
  experienceYears: number | null;
  verified: boolean;
  bio: string | null;
  sourceUrl?: string | null;
  photoUrl?: string | null;
}

// Sample years of experience options
const yearsOptions = Array.from({ length: 40 }, (_, i) => i + 1).map(year => ({
  value: year.toString(),
  label: year.toString()
}));

export default function DoctorProfilePage() {
  const { state } = useAuth()
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [profileData, setProfileData] = useState<ProviderProfile | null>(null)
  const [originalData, setOriginalData] = useState<ProviderProfile | null>(null)
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null)
  
  // Fetch provider profile data on component mount
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        if (state.user?.id) {
          setIsLoading(true)
          console.log("Fetching provider data with ID:", state.user.id)
          const data = await apiGet<any>(`/providers/${state.user.id}`)
          console.log("Raw provider data from server:", data)
          
          // Convert snake_case to camelCase if needed
          const mappedData: ProviderProfile = {
            id: data.id,
            email: data.email,
            name: data.name,
            phone: data.phone,
            specialization: data.specialization,
            // Handle both camelCase and snake_case properties
            licenseNumber: data.licenseNumber || data.license_number,
            location: data.location,
            experienceYears: data.experienceYears || data.experience_years,
            verified: data.verified || data.is_verified,
            bio: data.bio,
            sourceUrl: data.sourceUrl || data.source_url || null,
            photoUrl: (state.user as any)?.avatar || null
          }
          
          console.log("Mapped provider data:", mappedData)
          setProfileData(mappedData)
          setOriginalData(mappedData)
          
          // Set profile image URL from user data; fallback to permit-all URL
          let img = (state.user as any)?.profile_url || (state.user as any)?.profileUrl || (state.user as any)?.avatar || mappedData.photoUrl || null
          if (!img && state.user.id) {
            const url = await getUserProfileImageUrlPublic(state.user.id)
            img = url || null
          }
          if (img && state.user.id) {
            img = buildUserProfileImagePublic(state.user.id, img) || img
          }
          setProfileImageUrl(img)
        }
      } catch (error) {
        console.error("Failed to fetch provider profile:", error)
        toast({
          title: "Error",
          description: "Failed to load profile data. Please try again.",
          variant: "destructive"
        })
      } finally {
        setIsLoading(false)
      }
    }
    
    if (state.user) {
      fetchProfileData()
    }
  }, [state.user, toast])
  
  // Handle saving profile changes
  const handleSave = async () => {
    try {
      if (!profileData || !state.user?.id) return
      
      setIsLoading(true)
      
      // Validate required fields
      if (!profileData.name || profileData.name.trim() === '') {
        toast({
          title: "Validation Error",
          description: "Name is required",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      
      if (!profileData.licenseNumber || profileData.licenseNumber.trim() === '') {
        toast({
          title: "Validation Error",
          description: "License number is required",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      
      if (!profileData.specialization || profileData.specialization.trim() === '') {
        toast({
          title: "Validation Error",
          description: "Specialization is required",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      
      // Prepare data for the backend in the format it expects
      const requestData = {
        name: profileData.name.trim(),
        phone: profileData.phone || "",
        specialization: profileData.specialization.trim(),
        licenseNumber: profileData.licenseNumber.trim(), // This is camelCase in our code
        // Also include snake_case format for backward compatibility
        license_number: profileData.licenseNumber.trim(),
        location: profileData.location || "",
        experienceYears: profileData.experienceYears || 0, // This is camelCase in our code
        experience_years: profileData.experienceYears || 0, // Also include snake_case
        bio: profileData.bio || "",
        sourceUrl: profileData.sourceUrl || undefined,
        source_url: profileData.sourceUrl || undefined
      }
      
      console.log("Sending profile update data:", requestData)
      
      // The server already adds the /api/v1 context path
      const response = await apiPut<any>(
        `/providers/${state.user.id}/profile`, 
        requestData
      )
      
      console.log("Server response after update:", response)
      
      // Map the response to our ProviderProfile format
      const updatedData: ProviderProfile = {
        id: response.id,
        email: response.email,
        name: response.name,
        phone: response.phone,
        specialization: response.specialization,
        licenseNumber: response.licenseNumber || response.license_number,
        location: response.location,
        experienceYears: response.experienceYears || response.experience_years,
        verified: response.verified || response.is_verified,
        bio: response.bio,
        sourceUrl: response.sourceUrl || response.source_url || null,
        photoUrl: profileData.photoUrl || null
      }
      
      setProfileData(updatedData)
      setOriginalData(updatedData)
      setIsEditing(false)
      toast({
        title: "Success",
        description: "Your profile has been updated successfully.",
        variant: "default"
      })
    } catch (error) {
      console.error("Failed to update profile:", error)
      
      // Extract validation errors if available
      let errorMessage = "Failed to update profile. Please try again."
      
      if (error instanceof Error) {
        const errorText = error.message;
        try {
          if (errorText.includes('{')) {
            // Try to extract JSON part of the error message
            const jsonStartIndex = errorText.indexOf('{');
            const jsonStr = errorText.substring(jsonStartIndex);
            const errorData = JSON.parse(jsonStr);
            
            if (errorData.validation_errors) {
              // Format validation errors
              errorMessage = Object.entries(errorData.validation_errors)
                .map(([field, msg]) => `${field}: ${msg}`)
                .join(', ');
            } else if (errorData.message) {
              errorMessage = errorData.message;
            }
          }
        } catch (parseError) {
          console.error("Error parsing error response:", parseError);
        }
      }
      
      toast({
        title: "Update Failed",
        description: errorMessage,
        variant: "destructive"
      })
      
      // Revert to original data on error
      setProfileData(originalData)
    } finally {
      setIsLoading(false)
    }
  }
  
  // Handle input changes
  const handleInputChange = (field: string, value: string | number | boolean) => {
    if (!profileData) return
    setProfileData((prev) => prev ? ({ ...prev, [field]: value }) : null)
  }
  
  // Cancel editing and revert changes
  const handleCancel = () => {
    setProfileData(originalData)
    setIsEditing(false)
  }
  
  // Get user initials for avatar
  const userInitials = profileData?.name
    ? profileData.name
        .split(' ')
        .map(part => part[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : "DR"

  if (isLoading && !profileData) {
    return (
      <DoctorLayout>
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-lg text-muted-foreground">Loading profile data...</p>
          </div>
        </div>
      </DoctorLayout>
    )
  }

  if (!profileData) {
    return (
      <DoctorLayout>
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <div className="text-center">
            <p className="text-lg text-muted-foreground">Error loading profile data. Please refresh the page and try again.</p>
            <Button onClick={() => window.location.reload()} className="mt-4">Refresh Page</Button>
          </div>
        </div>
      </DoctorLayout>
    )
  }

  return (
    <DoctorLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Doctor Profile</h1>
            <p className="text-muted-foreground">Manage your personal and professional information</p>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button 
                  onClick={handleCancel}
                  variant="outline"
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleSave}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </>
            ) : (
              <Button 
                onClick={() => setIsEditing(true)}
                className="bg-blue-600 hover:bg-blue-700"
                disabled={isLoading}
              >
                Edit Profile
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
          {/* Left column - personal info */}
          <div className="space-y-6">
            <Card className="overflow-hidden border-0 shadow-lg">
              <div className="h-24 bg-gradient-to-r from-blue-600 to-cyan-600"></div>
              <CardContent className="relative pt-0 -mt-12 space-y-6">
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    <div className="h-32 w-32 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-700 text-3xl font-bold border-4 border-white shadow-lg">
                      {profileImageUrl ? (
                        <img 
                          src={profileImageUrl} 
                          alt={`${profileData.name}'s profile`}
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        profileData.name
                          .split(" ")
                          .map((n) => n && n[0])
                          .join("")
                          .toUpperCase()
                      )}
                    </div>
                  </div>
                  
                  <ProfileImageChangeDialog
                    currentImageUrl={profileImageUrl}
                    userName={profileData.name}
                    onImageUpdate={setProfileImageUrl}
                  >
                    <Button variant="outline" size="sm">
                      <Camera className="w-4 h-4 mr-2" />
                      Change Profile
                    </Button>
                  </ProfileImageChangeDialog>
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold">{profileData.name}</h2>
                  <p className="text-muted-foreground">{profileData.specialization}</p>
                </div>
                <div className="pt-2 space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Award className="h-4 w-4" />
                    <span className="text-sm">License: {profileData.licenseNumber || "Not specified"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm">{profileData.experienceYears !== null ? `${profileData.experienceYears} years of experience` : "Experience not specified"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm">{profileData.location || "No location set"}</span>
                  </div>
                  {profileData.sourceUrl && (
                    <div className="pt-2">
                      <div className="text-xs text-muted-foreground mb-1">Verification (BMDC)</div>
                      <div className="bg-white border rounded-lg p-3 inline-block">
                        <QRCode value={profileData.sourceUrl} size={112} />
                      </div>
                    </div>
                  )}
                </div>
                <div className="pt-2 flex items-center justify-between">
                  <BMDCVerificationDialog 
                    triggerText={profileData.verified ? "Re-verify BMDC" : "Verify BMDC"}
                    onVerified={async ({ sourceUrl, photoUrl, registrationNo }) => {
                      try {
                        setIsLoading(true)
                        // update local UI immediately
                        setProfileData(prev => prev ? ({ ...prev, sourceUrl: sourceUrl || prev.sourceUrl, licenseNumber: registrationNo || prev.licenseNumber, photoUrl: photoUrl || prev.photoUrl, verified: true }) : prev)
                        await handleSave()
                        toast({ title: 'Verification saved', description: 'BMDC verification details updated.' })
                      } catch (e: any) {
                        toast({ title: 'Save failed', description: e?.message || '', variant: 'destructive' })
                      } finally {
                        setIsLoading(false)
                      }
                    }}
                  />
                </div>
              </CardContent>
            </Card>

          </div>

          {/* Right column - professional info */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <CardTitle>Personal Information</CardTitle>
                </div>
                <CardDescription>Update your personal contact details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input 
                      id="fullName" 
                      value={profileData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      readOnly={!isEditing} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      value={profileData.email}
                      readOnly 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <Input 
                      id="phoneNumber" 
                      value={profileData.phone || ""}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      readOnly={!isEditing} 
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-blue-600" />
                  <CardTitle>Professional Information</CardTitle>
                </div>
                <CardDescription>Your medical credentials and specializations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="specialty">Specialization</Label>
                  <Input 
                    id="specialty" 
                    value={profileData.specialization}
                    onChange={(e) => handleInputChange("specialization", e.target.value)}
                    readOnly={!isEditing} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="licenseNumber">License Number</Label>
                  <Input 
                    id="licenseNumber" 
                    value={profileData.licenseNumber}
                    onChange={(e) => handleInputChange("licenseNumber", e.target.value)}
                    readOnly={!isEditing} 
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="yearsOfExperience">Years of Experience</Label>
                    {isEditing ? (
                      <Select 
                        value={(profileData.experienceYears?.toString() || "")} 
                        onValueChange={(value) => handleInputChange("experienceYears", parseInt(value))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select years" />
                        </SelectTrigger>
                        <SelectContent>
                          {yearsOptions.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input 
                        id="yearsOfExperience" 
                        value={profileData.experienceYears !== null ? profileData.experienceYears.toString() : "Not specified"}
                        readOnly 
                      />
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Practice Location</Label>
                    <Input 
                      id="location" 
                      value={profileData.location || ""}
                      onChange={(e) => handleInputChange("location", e.target.value)}
                      readOnly={!isEditing} 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio">Professional Biography</Label>
                  <Textarea 
                    id="bio" 
                    rows={5} 
                    value={profileData.bio || ""}
                    onChange={(e) => handleInputChange("bio", e.target.value)}
                    readOnly={!isEditing}
                    className="resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-blue-600" />
                  <CardTitle>Verification Documents</CardTitle>
                </div>
                <CardDescription>Verify your credentials using BMDC</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={profileData.verified ? "border-green-200 text-green-700" : "border-orange-200 text-orange-700"}>
                    {profileData.verified ? "Verified" : "Pending"}
                  </Badge>
                  {profileData.sourceUrl && (
                    <Button asChild variant="outline" size="sm">
                      <a href={profileData.sourceUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1">
                        View Source <QrCode className="w-4 h-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DoctorLayout>
  )
}