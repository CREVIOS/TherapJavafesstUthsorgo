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
import { useState } from "react"
import { UserCheck, Shield, Calendar, Key, Building, Mail, Phone } from "lucide-react"

export default function AdminProfilePage() {
  const { state } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  
  // Admin user data based on database schema fields
  const [profileData, setProfileData] = useState({
    // From users table
    name: state.user?.name || "Admin User",
    email: state.user?.email || "admin@uthsorgo.com",
    phone: state.user?.phone || "+880 1712-345678",
    
    // From admin_users table
    access_level: "SUPER_ADMIN", // From the access_level field in admin_users
    department: "IT Administration", // From the department field in admin_users
    
    // Additional UI fields not in DB schema
    employee_id: "ADM-12345",
    joined_date: "2023-01-15"
  })
  
  const handleSave = () => {
    console.log("Saving profile data:", profileData);
    setIsEditing(false);
  }
  
  const handleInputChange = (field: string, value: string) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  }
  
  const userInitials = profileData.name
    ? profileData.name
        .split(' ')
        .map(part => part[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : "AD"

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
              <Avatar className="h-24 w-24 border-4 border-white shadow-md -mt-12">
                <AvatarImage src={state.user?.avatar} />
                <AvatarFallback className="bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 text-2xl font-bold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              
              <div className="pt-2 md:pt-0 pb-2 flex-1">
                <h2 className="text-2xl font-bold">{profileData.name}</h2>
                <p className="text-muted-foreground">{profileData.access_level} • {profileData.department}</p>
              </div>
              
              <Button 
                variant={isEditing ? "default" : "outline"} 
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                className={isEditing ? "bg-indigo-600 hover:bg-indigo-700" : ""}
              >
                {isEditing ? "Save Changes" : "Edit Profile"}
              </Button>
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
                    <p className="text-sm text-muted-foreground">Full System Access</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium">Department</p>
                    <p className="text-sm text-muted-foreground">{profileData.department}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium">Account Status</p>
                    <p className="text-sm text-muted-foreground">Active</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium">Joined</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(profileData.joined_date).toLocaleDateString('en-US', {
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
                  Security Status
                </CardTitle>
                <CardDescription>Account security information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-green-50 border border-green-100 rounded-lg flex items-start gap-3">
                  <UserCheck className="h-5 w-5 text-green-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-green-800">2FA Enabled</p>
                    <p className="text-sm text-green-700">Two-factor authentication is active</p>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg flex items-start gap-3">
                  <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-800">Last Password Change</p>
                    <p className="text-sm text-blue-700">30 days ago</p>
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
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      readOnly={!isEditing} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <Input 
                      id="phoneNumber" 
                      value={profileData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      readOnly={!isEditing} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="employeeId">Employee ID</Label>
                    <Input 
                      id="employeeId" 
                      value={profileData.employee_id}
                      onChange={(e) => handleInputChange("employee_id", e.target.value)}
                      readOnly={!isEditing} 
                    />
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
                    value={profileData.department}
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
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="accessLevel">Access Level</Label>
                    <Select
                      value={profileData.access_level}
                      onValueChange={(value) => handleInputChange("access_level", value)}
                      disabled={!isEditing}
                    >
                      <SelectTrigger id="accessLevel">
                        <SelectValue placeholder="Select access level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                        <SelectItem value="MODERATOR">Moderator</SelectItem>
                        <SelectItem value="ANALYST">Analyst</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="responsibilities">Responsibilities</Label>
                  <Textarea 
                    id="responsibilities" 
                    rows={3} 
                    readOnly={!isEditing}
                    defaultValue="System administration, user management, security oversight, platform configuration, and performance monitoring for the Uthsorgo Healthcare platform."
                  />
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </AdminLayout>
  )
}