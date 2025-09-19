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
  formatBloodTypeForDisplay: (bloodType: string | null) => string;
}

export function PersonalInfoTab({ 
  profileData, 
  formatBloodTypeForDisplay
}: PersonalInfoTabProps) {
  console.log("🎨 [PERSONAL INFO TAB] Rendering with data:", {
    hasData: !!profileData,
    name: profileData?.name,
    email: profileData?.email,
    phone: profileData?.phone,
    gender: profileData?.gender,
    bloodType: profileData?.bloodType,
    dateOfBirth: profileData?.dateOfBirth,
    maritalStatus: profileData?.maritalStatus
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
              <Label>Full Name</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.name || "Not provided"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.email || "Not provided"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.phone || "Not provided"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Date of Birth</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">
                  {profileData.dateOfBirth 
                    ? new Date(profileData.dateOfBirth).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })
                    : "Not provided"
                  }
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">
                  {profileData.gender 
                    ? (profileData.gender === "MALE" ? "Male" : 
                       profileData.gender === "FEMALE" ? "Female" : 
                       profileData.gender === "OTHER" ? "Other" : "Prefer not to say")
                    : "Not provided"
                  }
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Blood Type</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{formatBloodTypeForDisplay(profileData.bloodType ?? null)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Height (cm)</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.height || "Not provided"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Weight (kg)</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.weight || "Not provided"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Occupation</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.occupation || "Not provided"}</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Marital Status</Label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-sm font-medium">{profileData.maritalStatus || "Not provided"}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Address</Label>
            <div className="p-3 bg-gray-50 rounded-md border">
              <p className="text-sm font-medium">{profileData.address || "Not provided"}</p>
            </div>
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
                    </Badge>
                  ))
                ) : (
                  <span className="text-gray-400 text-sm">No allergies recorded</span>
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
