"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  User, 
  Droplets,
  Calendar,
  AlertTriangle,
} from "lucide-react"
import { PatientProfile } from "@/components/patient/patient-profile-types"

// Helper functions for blood type conversion
function formatBloodTypeForDisplay(bloodType: string | null): string {
  if (!bloodType) return "Unknown";

  // Convert from backend enum to human-readable format
  switch (bloodType) {
    case "A_POSITIVE": return "A+";
    case "A_NEGATIVE": return "A-";
    case "B_POSITIVE": return "B+";
    case "B_NEGATIVE": return "B-";
    case "AB_POSITIVE": return "AB+";
    case "AB_NEGATIVE": return "AB-";
    case "O_POSITIVE": return "O+";
    case "O_NEGATIVE": return "O-";
    default: return bloodType; // Use as-is if not recognized
  }
}

// Gender options based on db schema enum
const genderOptions = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"];

// Blood type options based on db schema enum
const bloodTypeOptions = ["A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE", "O_POSITIVE", "O_NEGATIVE"];

interface PersonalInfoTabProps {
  profileData: PatientProfile;
  isEditing: boolean;
  handleInputChange: (field: keyof PatientProfile, value: PatientProfile[keyof PatientProfile]) => void;
  handleAllergyAdd: (allergy: string) => void;
  handleAllergyRemove: (allergy: string) => void;
}

export function PersonalInfoTab({ 
  profileData, 
  isEditing, 
  handleInputChange, 
  handleAllergyAdd,
  handleAllergyRemove
}: PersonalInfoTabProps) {
  console.log("🎨 [PERSONAL INFO TAB] Rendering with data:", {
    hasData: !!profileData,
    name: profileData?.name,
    email: profileData?.email,
    phone: profileData?.phone,
    gender: profileData?.gender,
    bloodType: profileData?.bloodType,
    dateOfBirth: profileData?.dateOfBirth,
    maritalStatus: profileData?.maritalStatus,
    isEditing
  });
  
  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            Personal Information
          </CardTitle>
          <CardDescription>Your basic personal and contact information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Personal Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={profileData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={profileData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                value={profileData.phone ?? ''}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={profileData.dateOfBirth || ""}
                onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select
                value={profileData.gender || ""}
                onValueChange={(value) => handleInputChange("gender", value)}
                disabled={!isEditing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {genderOptions.map(option => (
                    <SelectItem key={option} value={option}>
                      {option === "MALE" ? "Male" : 
                      option === "FEMALE" ? "Female" : 
                      option === "OTHER" ? "Other" : "Prefer not to say"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bloodType">Blood Type</Label>
              <Select
                value={profileData.bloodType || ""}
                onValueChange={(value) => handleInputChange("bloodType", value)}
                disabled={!isEditing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood type" />
                </SelectTrigger>
                <SelectContent>
                  {bloodTypeOptions.map(option => (
                    <SelectItem key={option} value={option}>
                      {formatBloodTypeForDisplay(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                value={profileData.height || ""}
                onChange={(e) => handleInputChange("height", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                value={profileData.weight || ""}
                onChange={(e) => handleInputChange("weight", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="occupation">Occupation</Label>
              <Input
                id="occupation"
                value={profileData.occupation || ""}
                onChange={(e) => handleInputChange("occupation", e.target.value)}
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maritalStatus">Marital Status</Label>
              <Select
                value={profileData.maritalStatus || ""}
                onValueChange={(value) => handleInputChange("maritalStatus", value)}
                disabled={!isEditing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select marital status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Single">Single</SelectItem>
                  <SelectItem value="Married">Married</SelectItem>
                  <SelectItem value="Divorced">Divorced</SelectItem>
                  <SelectItem value="Widowed">Widowed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              value={profileData.address || ""}
              onChange={(e) => handleInputChange("address", e.target.value)}
              disabled={!isEditing}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Key Medical Info Card */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-red-600" />
            Key Medical Information
          </CardTitle>
          <CardDescription>Important medical information for emergencies</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Droplets className="w-5 h-5 text-red-600" />
                <h3 className="font-semibold">Blood Type</h3>
              </div>
              <p className="text-2xl font-bold text-center">
                {formatBloodTypeForDisplay(profileData.bloodType ?? null)}
              </p>
            </div>
            
            <div className="p-4 bg-red-50 border border-red-100 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="font-semibold">Allergies</h3>
              </div>
              <div className="flex flex-wrap gap-1">
                {profileData.allergies && profileData.allergies.length > 0 ? (
                  profileData.allergies.map((allergy: string, index: number) => (
                    <Badge key={index} variant="outline" className="bg-white">
                      {allergy}
                      {isEditing && (
                        <button 
                          className="ml-1 text-red-500 hover:text-red-700"
                          onClick={() => handleAllergyRemove(allergy)}
                        >
                          ×
                        </button>
                      )}
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400 text-sm">No allergies recorded</span>
                )}
                {isEditing && (
                  <Input 
                    className="mt-2 w-full"
                    placeholder="Add new allergy and press Enter"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleAllergyAdd((e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = '';
                      }
                    }}
                  />
                )}
              </div>
            </div>
            
            <div className="p-4 bg-green-50 border border-green-100 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold">Date of Birth</h3>
              </div>
              {profileData.dateOfBirth ? (
                <>
                  <p className="text-center">{new Date(profileData.dateOfBirth).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}</p>
                  <p className="text-center text-sm text-muted-foreground mt-1">
                    {(() => {
                      const today = new Date();
                      const birthDate = new Date(profileData.dateOfBirth);
                      let age = today.getFullYear() - birthDate.getFullYear();
                      const monthDiff = today.getMonth() - birthDate.getMonth();
                      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                      }
                      return `${age} years old`;
                    })()}
                  </p>
                </>
              ) : (
                <p className="text-center text-gray-400">Not specified</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
