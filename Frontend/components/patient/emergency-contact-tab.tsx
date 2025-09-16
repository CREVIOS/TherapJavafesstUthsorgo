"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Phone, 
  Mail, 
  Download, 
  Plus,
  Droplets,
  Heart,
  AlertTriangle,
  AlertCircle,
  Calendar,
} from "lucide-react"
import { PatientProfile } from "./patient-profile-types"

interface EmergencyContactTabProps {
  profileData: PatientProfile;
  isEditing: boolean;
  handleInputChange: (field: keyof PatientProfile, value: PatientProfile[keyof PatientProfile]) => void;
  formatBloodTypeForDisplay: (bloodType: string | null) => string;
}

export function EmergencyContactTab({ 
  profileData, 
  isEditing,
  handleInputChange,
  formatBloodTypeForDisplay
}: EmergencyContactTabProps) {
  console.log("🎨 [EMERGENCY CONTACT TAB] Rendering with data:", {
    hasData: !!profileData,
    emergencyContact: profileData?.emergencyContact,
    allergies: profileData?.allergies,
    medicalHistory: profileData?.medicalHistory,
    isEditing
  });
  
  return (
    <div className="space-y-6">
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-red-600" />
            Emergency Contacts
          </CardTitle>
          <CardDescription>People to contact in case of emergency</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 border rounded-lg">
              {isEditing ? (
                <div className="space-y-4">
                  <h3 className="font-semibold">Primary Emergency Contact</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emergencyName">Name</Label>
                      <Input
                        id="emergencyName"
                        data-emergency="name"
                        value={profileData.emergencyContact?.name || ""}
                        onChange={(e) => handleInputChange("emergencyContact", {
                          ...profileData.emergencyContact,
                          name: e.target.value
                        })}
                        placeholder="Emergency contact name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergencyPhone">Phone</Label>
                      <Input
                        id="emergencyPhone"
                        data-emergency="phone"
                        value={profileData.emergencyContact?.phone || ""}
                        onChange={(e) => handleInputChange("emergencyContact", {
                          ...profileData.emergencyContact,
                          phone: e.target.value
                        })}
                        placeholder="Emergency contact phone"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="emergencyEmail">Email</Label>
                      <Input
                        id="emergencyEmail"
                        data-emergency="email"
                        type="email"
                        value={profileData.emergencyContact?.email || ""}
                        onChange={(e) => handleInputChange("emergencyContact", {
                          ...profileData.emergencyContact,
                          email: e.target.value
                        })}
                        placeholder="Emergency contact email"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{profileData.emergencyContact?.name || "No primary contact set"}</h3>
                    <p className="text-sm text-gray-600">Primary Emergency Contact</p>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-1">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">{profileData.emergencyContact?.phone || "No phone number"}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">{profileData.emergencyContact?.email || "No email"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <Button variant="outline" className="w-full bg-transparent">
              <Plus className="w-4 h-4 mr-2" />
              Add Emergency Contact
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-lg border-0 border-red-100">
        <CardHeader className="bg-red-50 text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <CardTitle>Medical Emergency Information</CardTitle>
          </div>
          <CardDescription className="text-red-700">Critical information for emergency responders</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="flex justify-center mb-4">
            <Button className="bg-red-600 hover:bg-red-700">
              <Download className="w-4 h-4 mr-2" />
              Download Emergency Medical ID
            </Button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 p-3 border rounded-lg">
              <div className="flex items-center gap-2 font-semibold">
                <Droplets className="h-4 w-4 text-red-500" />
                Blood Type
              </div>
              <p>{formatBloodTypeForDisplay(profileData.bloodType ?? null)}</p>
            </div>
            
            <div className="space-y-2 p-3 border rounded-lg">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Allergies
              </div>
              <div className="flex flex-wrap gap-1">
                {Array.isArray(profileData.allergies) ? profileData.allergies.map((allergy, index) => (
                  <Badge key={index} variant="outline">{allergy}</Badge>
                )) : null}
              </div>
            </div>
            
            <div className="space-y-2 p-3 border rounded-lg">
              <div className="flex items-center gap-2 font-semibold">
                <Heart className="h-4 w-4 text-red-500" />
                Medical Conditions
              </div>
              <div className="flex flex-wrap gap-1">
                {Array.isArray(profileData.medicalHistory?.conditions) && profileData.medicalHistory.conditions.length > 0 ? (
                  profileData.medicalHistory.conditions.map((condition, index) => (
                    <Badge key={index} variant="outline">{condition}</Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">None recorded</span>
                )}
              </div>
              {Array.isArray(profileData.medicalHistory?.medications) && profileData.medicalHistory.medications.length > 0 && (
                <div className="mt-2 w-full">
                  <p className="text-sm font-semibold mb-1">Medications:</p>
                  {profileData.medicalHistory.medications.map((med, idx) => (
                    <Badge key={idx} variant="outline" className="mr-1 mb-1">{med}</Badge>
                  ))}
                </div>
              )}
            </div>
            
            <div className="p-4 bg-white border border-green-100 rounded-lg">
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
