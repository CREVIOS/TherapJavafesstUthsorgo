"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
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
import { UserCheck, Shield, Calendar, Key, Building, Mail, Phone, Loader2, Camera } from "lucide-react"
import { getAdminProfile, updateAdminProfile, getAdminStatistics, type AdminProfile, type AdminStatistics, getUserProfileImageUrlPublic, buildUserProfileImagePublic } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { ProfileImageChangeDialog } from "@/components/profile/profile-image-change-dialog"

export default function AdminProfilePage() {
  const { state } = useAuth()
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profileData, setProfileData] = useState<AdminProfile | null>(null)
  const [statistics, setStatistics] = useState<AdminStatistics | null>(null)
  const [editData, setEditData] = useState<Partial<AdminProfile>>({})
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null)
  
  // Load admin profile data on component mount
  useEffect(() => {
    const loadProfileData = async () => {
      try {
        setLoading(true)
        const [profile, stats] = await Promise.all([
          getAdminProfile(),
          getAdminStatistics()
        ])
        setProfileData(profile)
        setStatistics(stats)
        setEditData({
          name: profile.name,
          phone: profile.phone,
          access_level: profile.access_level,
          department: profile.department
        })
        
        // Set profile image URL from user data; fallback to permit-all endpoint if needed
        let img = profile.profile_url || (state.user as any)?.profileUrl || (state.user as any)?.avatar || null
        if (!img && profile.id) {
          const url = await getUserProfileImageUrlPublic(profile.id)
          img = url || null
        }
        if (img && profile.id) {
          img = buildUserProfileImagePublic(profile.id, img) || img
        }
        setProfileImageUrl(img)
      } catch (error) {
        console.error('Error loading admin profile:', error)
        toast({
          title: "Error",
          description: "Failed to load admin profile data",
          variant: "destructive"
        })
      } finally {
        setLoading(false)
      }
    }

    loadProfileData()
  }, [toast])
  
  const handleSave = async () => {
    if (!profileData) return
    
    try {
      setSaving(true)
      const response = await updateAdminProfile(editData)
      
      if (response.success) {
        setProfileData(response.profile)
        setIsEditing(false)
        toast({
          title: "Success",
          description: "Profile updated successfully"
        })
      } else {
        throw new Error(response.message)
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }
  
  const handleInputChange = (field: string, value: string) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleCancel = () => {
    if (profileData) {
      setEditData({
        name: profileData.name,
        phone: profileData.phone,
        access_level: profileData.access_level,
        department: profileData.department
      })
    }
    setIsEditing(false)
  }
  
  const userInitials = profileData?.name
    ? profileData.name
        .split(' ')
        .map(part => part[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : "AD"

  if (loading) {
    return (
      <AdminLayout 
        title="My Profile" 
        description="Manage your personal information and account preferences"
      >
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading profile...</span>
        </div>
      </AdminLayout>
    )
  }

  if (!profileData) {
    return (
      <AdminLayout 
        title="My Profile" 
        description="Manage your personal information and account preferences"
      >
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Failed to load profile data</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout 
      title="My Profile" 
      description="Manage your personal information and account preferences"
    >
      <div className="space-y-6">
        {/* Header with profile banner */}
        <div className="rounded-xl overflow-hidden shadow-lg bg-white">
          <div className="h-32 bg-gradient-to-r from-purple-600 to-indigo-600"></div>
          <div className="px-6 pb-6 relative">
            <div className="flex flex-col md:flex-row md:items-end gap-4">
              <div className="flex flex-col items-center md:items-start">
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    <div className="h-32 w-32 rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center text-purple-700 text-3xl font-bold border-4 border-white shadow-lg">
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
              </div>
              
              <div className="pt-2 md:pt-0 pb-2 flex-1">
                <h2 className="text-2xl font-bold">{profileData.name}</h2>
                <p className="text-muted-foreground">{profileData.display_title}</p>
              </div>
              
              <div className="flex gap-2">
                {isEditing ? (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleSave}
                      disabled={saving}
                      className="bg-indigo-600 hover:bg-indigo-700"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </>
                ) : (
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(true)}
                  >
                    Edit Profile
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
          {/* Left column - admin info */}
          <div className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-indigo-600" />
                  Administrative Access
                </CardTitle>
                <CardDescription>Your system permissions and role</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Access Level</span>
                  <Badge className="bg-indigo-500">{profileData.access_level}</Badge>
                </div>
                <Separator />
                <div className="flex items-center gap-2">
                  <Key className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-sm font-medium">Permission Group</p>
                    <p className="text-sm text-muted-foreground">
                      {profileData.is_super_admin ? "Full System Access" : "Limited Access"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium">Department</p>
                    <p className="text-sm text-muted-foreground">{profileData.department || "Not specified"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium">Account Status</p>
                    <p className="text-sm text-muted-foreground">{profileData.is_active ? "Active" : "Inactive"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium">Joined</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(profileData.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-red-600" />
                  Capabilities
                </CardTitle>
                <CardDescription>Your administrative capabilities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">User Management</span>
                    <Badge variant={profileData.can_manage_users ? "default" : "secondary"}>
                      {profileData.can_manage_users ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Report Access</span>
                    <Badge variant={profileData.can_view_reports ? "default" : "secondary"}>
                      {profileData.can_view_reports ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Settings Management</span>
                    <Badge variant={profileData.can_manage_settings ? "default" : "secondary"}>
                      {profileData.can_manage_settings ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Patient Data Access</span>
                    <Badge variant={profileData.can_access_patient_data ? "default" : "secondary"}>
                      {profileData.can_access_patient_data ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Provider Management</span>
                    <Badge variant={profileData.can_manage_providers ? "default" : "secondary"}>
                      {profileData.can_manage_providers ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column - personal info */}
          <div className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-indigo-600" />
                  <CardTitle>Personal Information</CardTitle>
                </div>
                <CardDescription>Update your personal details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input 
                      id="fullName" 
                      value={isEditing ? (editData.name || "") : profileData.name}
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
                      readOnly={true}
                      className="bg-gray-50"
                    />
                    <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <Input 
                      id="phoneNumber" 
                      value={isEditing ? (editData.phone || "") : (profileData.phone || "")}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      readOnly={!isEditing} 
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="userId">User ID</Label>
                    <Input 
                      id="userId" 
                      value={profileData.id}
                      readOnly={true}
                      className="bg-gray-50"
                    />
                    <p className="text-xs text-muted-foreground">System generated ID</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-0">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Building className="w-5 h-5 text-indigo-600" />
                  <CardTitle>Administrative Details</CardTitle>
                </div>
                <CardDescription>Your administrative information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Select
                    value={isEditing ? (editData.department || "") : (profileData.department || "")}
                    onValueChange={(value) => handleInputChange("department", value)}
                    disabled={!isEditing}
                  >
                    <SelectTrigger id="department">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IT Administration">IT Administration</SelectItem>
                      <SelectItem value="Medical Affairs">Medical Affairs</SelectItem>
                      <SelectItem value="Operations">Operations</SelectItem>
                      <SelectItem value="Human Resources">Human Resources</SelectItem>
                      <SelectItem value="Finance">Finance</SelectItem>
                      <SelectItem value="Quality Assurance">Quality Assurance</SelectItem>
                      <SelectItem value="Compliance">Compliance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="accessLevel">Access Level</Label>
                    <Select
                      value={isEditing ? (editData.access_level || "") : profileData.access_level}
                      onValueChange={(value) => handleInputChange("access_level", value)}
                      disabled={!isEditing}
                    >
                      <SelectTrigger id="accessLevel">
                        <SelectValue placeholder="Select access level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                        <SelectItem value="SYSTEM_ADMIN">System Admin</SelectItem>
                        <SelectItem value="DEPARTMENT_ADMIN">Department Admin</SelectItem>
                        <SelectItem value="SUPPORT_ADMIN">Support Admin</SelectItem>
                        <SelectItem value="READ_ONLY_ADMIN">Read-Only Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {statistics && (
                  <div className="space-y-2">
                    <Label>Profile Statistics</Label>
                    <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium">Profile Completion</p>
                        <p className="text-2xl font-bold text-indigo-600">{statistics.profile_completion}%</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Permissions</p>
                        <p className="text-2xl font-bold text-green-600">{statistics.permissions_count}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </AdminLayout>
  )
}