"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Heart, 
  AlertTriangle, 
  Plus,
  UserCircle,
  AlertCircle,
  Droplets,
} from "lucide-react"
import { PatientProfile } from "./patient-profile-types"

interface MedicalHistoryTabProps {
  profileData: PatientProfile;
  isEditing: boolean;
  handleInputChange: (field: string, value: any) => void;
  setIsEditing: (value: boolean) => void;
}

export function MedicalHistoryTab({ 
  profileData, 
  isEditing,
  handleInputChange,
  setIsEditing
}: MedicalHistoryTabProps) {
  
  // Enhanced debug logging
  console.log("🎨 [MEDICAL HISTORY TAB] Rendering with data:");
  console.log("  - profileData:", !!profileData);
  console.log("  - medicalHistory:", profileData.medicalHistory);
  console.log("  - conditions:", profileData.medicalHistory?.conditions);
  console.log("  - surgeries:", profileData.medicalHistory?.surgeries);
  console.log("  - medications:", profileData.medicalHistory?.medications);
  console.log("  - isEditing:", isEditing);
  
  // Ensure we have valid arrays for rendering
  const conditions = Array.isArray(profileData.medicalHistory?.conditions) ? profileData.medicalHistory.conditions : [];
  const surgeries = Array.isArray(profileData.medicalHistory?.surgeries) ? profileData.medicalHistory.surgeries : [];
  const medications = Array.isArray(profileData.medicalHistory?.medications) ? profileData.medicalHistory.medications : [];
  
  console.log("🎨 [MEDICAL HISTORY TAB] Processed arrays:", {
    conditions: conditions.length,
    surgeries: surgeries.length,
    medications: medications.length
  });
  return (
    <div className="space-y-6">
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
            {isEditing ? (
              <div className="space-y-2">
                <Label>Medical Conditions</Label>
                <div className="space-y-2">
                  {conditions.map((condition, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input 
                        value={condition} 
                        data-medical-type="condition"
                        onChange={(e) => {
                          const newConditions = [...conditions];
                          newConditions[index] = e.target.value;
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
                            conditions: newConditions
                          });
                        }} 
                      />
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => {
                          const newConditions = conditions.filter((_, i) => i !== index);
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
                            conditions: newConditions
                          });
                        }}
                      >
                        <span className="sr-only">Remove</span>
                        ×
                      </Button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <Input 
                      placeholder="Add new condition"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                          const newValue = (e.target as HTMLInputElement).value.trim();
                          const newConditions = [...conditions, newValue];
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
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
                          const newConditions = [...conditions, newValue];
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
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
            ) : (
              <>
                {conditions.map((condition, index) => (
                  <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{condition}</h3>
                      </div>
                    </div>
                  </div>
                ))}
                {conditions.length === 0 && (
                  <div className="p-4 border border-dashed rounded-lg text-center">
                    <p className="text-muted-foreground">No medical conditions recorded</p>
                  </div>
                )}
                <Button variant="outline" className="w-full bg-transparent" onClick={() => setIsEditing(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Medical Condition
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Surgeries History */}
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
            {isEditing ? (
              <div className="space-y-2">
                <Label>Surgical History</Label>
                <div className="space-y-2">
                  {surgeries.map((surgery, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input 
                        value={surgery} 
                        data-medical-type="surgery"
                        onChange={(e) => {
                          const newSurgeries = [...surgeries];
                          newSurgeries[index] = e.target.value;
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
                            surgeries: newSurgeries
                          });
                        }} 
                      />
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => {
                          const newSurgeries = surgeries.filter((_, i) => i !== index);
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
                            surgeries: newSurgeries
                          });
                        }}
                      >
                        <span className="sr-only">Remove</span>
                        ×
                      </Button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <Input 
                      placeholder="Add new surgery"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                          const newValue = (e.target as HTMLInputElement).value.trim();
                          const newSurgeries = [...surgeries, newValue];
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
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
                          const newSurgeries = [...surgeries, newValue];
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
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
            ) : (
              <>
                {surgeries.map((surgery, index) => (
                  <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{surgery}</h3>
                      </div>
                    </div>
                  </div>
                ))}
                {surgeries.length === 0 && (
                  <div className="p-4 border border-dashed rounded-lg text-center">
                    <p className="text-muted-foreground">No surgical history recorded</p>
                  </div>
                )}
                <Button variant="outline" className="w-full bg-transparent" onClick={() => setIsEditing(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Surgical History
                </Button>
              </>
            )}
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
            {isEditing ? (
              <div className="space-y-2">
                <Label>Medications</Label>
                <div className="space-y-2">
                  {medications.map((medication, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input 
                        value={medication} 
                        data-medical-type="medication"
                        onChange={(e) => {
                          const newMedications = [...medications];
                          newMedications[index] = e.target.value;
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
                            medications: newMedications
                          });
                        }} 
                      />
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => {
                          const newMedications = medications.filter((_, i) => i !== index);
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
                            medications: newMedications
                          });
                        }}
                      >
                        <span className="sr-only">Remove</span>
                        ×
                      </Button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <Input 
                      placeholder="Add new medication"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                          const newValue = (e.target as HTMLInputElement).value.trim();
                          const newMedications = [...medications, newValue];
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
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
                          const newMedications = [...medications, newValue];
                          handleInputChange('medicalHistory', {
                            ...profileData.medicalHistory,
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
            ) : (
              <>
                {medications.map((medication, index) => (
                  <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{medication}</h3>
                      </div>
                    </div>
                  </div>
                ))}
                {medications.length === 0 && (
                  <div className="p-4 border border-dashed rounded-lg text-center">
                    <p className="text-muted-foreground">No medications recorded</p>
                  </div>
                )}
                <Button variant="outline" className="w-full bg-transparent" onClick={() => setIsEditing(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Medication
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Allergies */}
      <Card className="shadow-lg border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            Allergies & Reactions
          </CardTitle>
          <CardDescription>Known allergies and adverse reactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {isEditing ? (
              <div className="space-y-2">
                <Label>Allergies</Label>
                <div className="space-y-2">
                  {profileData.allergies?.map((allergy, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input 
                        value={allergy} 
                        onChange={(e) => {
                          const newAllergies = [...(profileData.allergies || [])];
                          newAllergies[index] = e.target.value;
                          handleInputChange('allergies', newAllergies);
                        }} 
                      />
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => {
                          const newAllergies = profileData.allergies?.filter((_, i) => i !== index) || [];
                          handleInputChange('allergies', newAllergies);
                        }}
                      >
                        <span className="sr-only">Remove</span>
                        ×
                      </Button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <Input 
                      placeholder="Add new allergy"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                          const newValue = (e.target as HTMLInputElement).value.trim();
                          const newAllergies = [...(profileData.allergies || []), newValue];
                          handleInputChange('allergies', newAllergies);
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
                          const newAllergies = [...(profileData.allergies || []), newValue];
                          handleInputChange('allergies', newAllergies);
                          input.value = '';
                        }
                      }}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {profileData.allergies && profileData.allergies.length > 0 ? (
                  profileData.allergies.map((allergy, index) => (
                    <div key={index} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{allergy}</h3>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 border border-dashed rounded-lg text-center">
                    <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">No allergies recorded</p>
                  </div>
                )}
                <Button variant="outline" className="w-full bg-transparent" onClick={() => setIsEditing(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Allergy
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
