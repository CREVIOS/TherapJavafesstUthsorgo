"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  User, 
  Phone, 
  Mail, 
  Calendar,
  Droplets,
  AlertTriangle,
  Heart,
  UserCircle,
  Plus,
  X,
  Loader2,
  Shield
} from "lucide-react"
import { PatientProfile } from "./patient-profile-types"
import { useToast } from "@/hooks/use-toast"

// Helper functions for blood type conversion
function formatBloodTypeForDisplay(bloodType: string | null): string {
  if (!bloodType) return "Unknown";
  switch (bloodType) {
    case "A_POSITIVE": return "A+";
    case "A_NEGATIVE": return "A-";
    case "B_POSITIVE": return "B+";
    case "B_NEGATIVE": return "B-";
    case "AB_POSITIVE": return "AB+";
    case "AB_NEGATIVE": return "AB-";
    case "O_POSITIVE": return "O+";
    case "O_NEGATIVE": return "O-";
    case "A+": return "A+";
    case "A-": return "A-";
    case "B+": return "B+";
    case "B-": return "B-";
    case "AB+": return "AB+";
    case "AB-": return "AB-";
    case "O+": return "O+";
    case "O-": return "O-";
    default: return bloodType;
  }
}

function formatBloodTypeForApi(bloodType: string | null): string | null {
  if (!bloodType) return null;
  const upper = bloodType.toUpperCase();
  if (upper.includes("POSITIVE") || upper.includes("NEGATIVE")) return upper;
  switch (upper) {
    case "A+": return "A_POSITIVE";
    case "A-": return "A_NEGATIVE";
    case "B+": return "B_POSITIVE";
    case "B-": return "B_NEGATIVE";
    case "AB+": return "AB_POSITIVE";
    case "AB-": return "AB_NEGATIVE";
    case "O+": return "O_POSITIVE";
    case "O-": return "O_NEGATIVE";
    default: return upper;
  }
}

// Gender options based on db schema enum
const genderOptions = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"];

// Blood type options based on db schema enum
const bloodTypeOptions = ["A_POSITIVE", "A_NEGATIVE", "B_POSITIVE", "B_NEGATIVE", "AB_POSITIVE", "AB_NEGATIVE", "O_POSITIVE", "O_NEGATIVE"];

interface EditProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  profileData: PatientProfile;
  onSave: (updatedData: PatientProfile) => Promise<void>;
}

export function EditProfileDialog({ isOpen, onClose, profileData, onSave }: EditProfileDialogProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<PatientProfile>(profileData)
  const [activeTab, setActiveTab] = useState("personal")

  // Update form data when profile data changes
  useEffect(() => {
    setFormData(profileData)
  }, [profileData])

  const handleInputChange = (field: keyof PatientProfile, value: unknown) => {
    setFormData((prev) => {
      let next: any = value as any
      
      if (field === 'height' || field === 'weight') {
        next = (value === '' || value == null) ? null : Number(value as any)
      } else if (field === 'medicalHistory' && value && typeof value === 'object') {
        const v = value as any
        next = {
          surgeries: Array.isArray(v.surgeries) ? v.surgeries.map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
          conditions: Array.isArray(v.conditions) ? v.conditions.map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
          medications: Array.isArray(v.medications) ? v.medications.map((s: string) => s.trim()).filter((s: string) => s.length > 0) : [],
        }
      } else if (field === 'emergencyContact' && value && typeof value === 'object') {
        const v = value as any
        next = {
          name: (v.name || '').trim(),
          email: (v.email || '').trim(),
          phone: (v.phone || '').trim(),
        }
      }

      return {
        ...prev,
        [field]: next as PatientProfile[keyof PatientProfile],
      }
    })
  }

  const handleAllergyAdd = (allergy: string) => {
    if (allergy && !formData.allergies?.includes(allergy)) {
      setFormData((prev) => ({
        ...prev,
        allergies: [...(prev.allergies || []), allergy]
      }))
    }
  }

  const handleAllergyRemove = (allergy: string) => {
    setFormData((prev) => ({
      ...prev,
      allergies: prev.allergies?.filter(item => item !== allergy) || []
    }))
  }

  const handleSave = async () => {
    try {
      setIsLoading(true)
      
      // Validate required fields
      if (!formData.name || formData.name.trim() === '') {
        toast({
          title: "Validation Error",
          description: "Name is required",
          variant: "destructive"
        });
        return;
      }
      
      await onSave(formData)
      
      toast({
        title: "Success", 
        description: "Profile updated successfully",
      })
      
      onClose()
    } catch (error) {
      console.error("Failed to update profile:", error)
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setFormData(profileData) // Reset to original data
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Edit Profile
          </DialogTitle>
          <DialogDescription>
            Update your personal and medical information
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="medical">Medical History</TabsTrigger>
            <TabsTrigger value="emergency">Emergency Contacts</TabsTrigger>
            <TabsTrigger value="insurance">Insurance</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  Personal Information
                </CardTitle>
                <CardDescription>Your basic personal and contact information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone ?? ''}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={formData.dateOfBirth || ""}
                      onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      value={formData.gender || ""}
                      onValueChange={(value) => handleInputChange("gender", value)}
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
                      value={formData.bloodType || ""}
                      onValueChange={(value) => handleInputChange("bloodType", value)}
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
                      type="number"
                      value={formData.height || ""}
                      onChange={(e) => handleInputChange("height", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weight">Weight (kg)</Label>
                    <Input
                      id="weight"
                      type="number"
                      value={formData.weight || ""}
                      onChange={(e) => handleInputChange("weight", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="occupation">Occupation</Label>
                    <Input
                      id="occupation"
                      value={formData.occupation || ""}
                      onChange={(e) => handleInputChange("occupation", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maritalStatus">Marital Status</Label>
                    <Select
                      value={formData.maritalStatus || ""}
                      onValueChange={(value) => handleInputChange("maritalStatus", value)}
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
                    value={formData.address || ""}
                    onChange={(e) => handleInputChange("address", e.target.value)}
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
                <div className="space-y-4">
                  <div className="p-4 bg-red-50 border border-red-100 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <h3 className="font-semibold">Allergies</h3>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {formData.allergies && formData.allergies.length > 0 ? (
                        formData.allergies.map((allergy: string, index: number) => (
                          <Badge key={index} variant="outline" className="bg-white">
                            {allergy}
                            <button 
                              className="ml-1 text-red-500 hover:text-red-700"
                              onClick={() => handleAllergyRemove(allergy)}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))
                      ) : (
                        <span className="text-gray-400 text-sm">No allergies recorded</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Add new allergy and press Enter"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleAllergyAdd((e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }}
                      />
                      <Button 
                        variant="outline" 
                        size="icon"
                        onClick={(e) => {
                          const input = (e.target as HTMLElement).closest('.flex')?.querySelector('input');
                          if (input && input.value.trim()) {
                            handleAllergyAdd(input.value.trim());
                            input.value = '';
                          }
                        }}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="medical" className="space-y-6">
            {/* Medical Conditions */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-600" />
                  Medical Conditions
                </CardTitle>
                <CardDescription>Your past and current medical conditions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Medical Conditions</Label>
                    <div className="space-y-2">
                      {(formData.medicalHistory?.conditions || []).map((condition, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input 
                            value={condition} 
                            onChange={(e) => {
                              const newConditions = [...(formData.medicalHistory?.conditions || [])];
                              newConditions[index] = e.target.value;
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                conditions: newConditions
                              });
                            }} 
                          />
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              const newConditions = (formData.medicalHistory?.conditions || []).filter((_, i) => i !== index);
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                conditions: newConditions
                              });
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex items-center gap-2">
                        <Input 
                          placeholder="Add new condition"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                              const newValue = (e.target as HTMLInputElement).value.trim();
                              const newConditions = [...(formData.medicalHistory?.conditions || []), newValue];
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                conditions: newConditions
                              });
                              (e.target as HTMLInputElement).value = '';
                            }
                          }} 
                        />
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={(e) => {
                            const input = (e.target as HTMLElement).closest('.flex')?.querySelector('input');
                            if (input && input.value.trim()) {
                              const newValue = input.value.trim();
                              const newConditions = [...(formData.medicalHistory?.conditions || []), newValue];
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                conditions: newConditions
                              });
                              input.value = '';
                            }
                          }}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Surgical History */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserCircle className="w-5 h-5 text-purple-600" />
                  Surgical History
                </CardTitle>
                <CardDescription>Past surgeries and procedures</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Surgical History</Label>
                    <div className="space-y-2">
                      {(formData.medicalHistory?.surgeries || []).map((surgery, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input 
                            value={surgery} 
                            onChange={(e) => {
                              const newSurgeries = [...(formData.medicalHistory?.surgeries || [])];
                              newSurgeries[index] = e.target.value;
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                surgeries: newSurgeries
                              });
                            }} 
                          />
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              const newSurgeries = (formData.medicalHistory?.surgeries || []).filter((_, i) => i !== index);
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                surgeries: newSurgeries
                              });
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex items-center gap-2">
                        <Input 
                          placeholder="Add new surgery"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                              const newValue = (e.target as HTMLInputElement).value.trim();
                              const newSurgeries = [...(formData.medicalHistory?.surgeries || []), newValue];
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                surgeries: newSurgeries
                              });
                              (e.target as HTMLInputElement).value = '';
                            }
                          }} 
                        />
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={(e) => {
                            const input = (e.target as HTMLElement).closest('.flex')?.querySelector('input');
                            if (input && input.value.trim()) {
                              const newValue = input.value.trim();
                              const newSurgeries = [...(formData.medicalHistory?.surgeries || []), newValue];
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                surgeries: newSurgeries
                              });
                              input.value = '';
                            }
                          }}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Medications */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-blue-600" />
                  Current Medications
                </CardTitle>
                <CardDescription>Prescription medications you are currently taking</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Medications</Label>
                    <div className="space-y-2">
                      {(formData.medicalHistory?.medications || []).map((medication, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Input 
                            value={medication} 
                            onChange={(e) => {
                              const newMedications = [...(formData.medicalHistory?.medications || [])];
                              newMedications[index] = e.target.value;
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                medications: newMedications
                              });
                            }} 
                          />
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => {
                              const newMedications = (formData.medicalHistory?.medications || []).filter((_, i) => i !== index);
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                medications: newMedications
                              });
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex items-center gap-2">
                        <Input 
                          placeholder="Add new medication"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                              const newValue = (e.target as HTMLInputElement).value.trim();
                              const newMedications = [...(formData.medicalHistory?.medications || []), newValue];
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                medications: newMedications
                              });
                              (e.target as HTMLInputElement).value = '';
                            }
                          }} 
                        />
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={(e) => {
                            const input = (e.target as HTMLElement).closest('.flex')?.querySelector('input');
                            if (input && input.value.trim()) {
                              const newValue = input.value.trim();
                              const newMedications = [...(formData.medicalHistory?.medications || []), newValue];
                              handleInputChange('medicalHistory', {
                                ...formData.medicalHistory,
                                medications: newMedications
                              });
                              input.value = '';
                            }
                          }}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emergency" className="space-y-6">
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
                  <h3 className="font-semibold">Primary Emergency Contact</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emergencyName">Name</Label>
                      <Input
                        id="emergencyName"
                        value={formData.emergencyContact?.name || ""}
                        onChange={(e) => handleInputChange("emergencyContact", {
                          ...formData.emergencyContact,
                          name: e.target.value
                        })}
                        placeholder="Emergency contact name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergencyPhone">Phone</Label>
                      <Input
                        id="emergencyPhone"
                        value={formData.emergencyContact?.phone || ""}
                        onChange={(e) => handleInputChange("emergencyContact", {
                          ...formData.emergencyContact,
                          phone: e.target.value
                        })}
                        placeholder="Emergency contact phone"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="emergencyEmail">Email</Label>
                      <Input
                        id="emergencyEmail"
                        type="email"
                        value={formData.emergencyContact?.email || ""}
                        onChange={(e) => handleInputChange("emergencyContact", {
                          ...formData.emergencyContact,
                          email: e.target.value
                        })}
                        placeholder="Emergency contact email"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="insurance" className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-600" />
                  Insurance Information
                </CardTitle>
                <CardDescription>Your health insurance details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="insuranceProvider">Insurance Provider</Label>
                    <Input
                      id="insuranceProvider"
                      value={formData.insuranceProvider || ""}
                      onChange={(e) => handleInputChange("insuranceProvider", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insuranceNumber">Policy Number</Label>
                    <Input
                      id="insuranceNumber"
                      value={formData.insuranceNumber || ""}
                      onChange={(e) => handleInputChange("insuranceNumber", e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={handleCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
